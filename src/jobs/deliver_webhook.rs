use hmac::{Hmac, KeyInit, Mac};
use laravel::http::client;
use laravel::model::update;
use laravel::queue::{Queueable, job};
use sha2::Sha256;

use crate::models::{Delivery, DeliveryStatus, Endpoint, Event};

/// Signs the exact bytes sent to the endpoint: `sha256=<hex hmac>`.
pub fn sign_payload(secret: &str, body: &[u8]) -> String {
    let mut mac = Hmac::<Sha256>::new_from_slice(secret.as_bytes()).expect("HMAC accepts any key");
    mac.update(body);

    format!("sha256={}", hex::encode(mac.finalize().into_bytes()))
}

#[derive(Queueable)]
pub struct DeliverWebhook {
    pub delivery_id: i64,
}

#[job(tries = 5, backoff = [5.seconds(), 30.seconds(), 2.minutes(), 10.minutes()], timeout = 30.seconds())]
impl DeliverWebhook {
    async fn handle(self) -> laravel::Result<()> {
        let mut delivery = Delivery::find_or_fail(self.delivery_id).await?;
        let endpoint = Endpoint::find_or_fail(delivery.endpoint_id).await?;
        let event = Event::find_or_fail(delivery.event_id).await?;

        let attempt = delivery.attempts + 1;
        let now = laravel::now();
        update!(delivery { attempts: attempt, last_attempt_at: Some(now) }).await?;

        // Sign the exact bytes we send so the receiver can verify them.
        let body = serde_json::to_string(&event.payload)?;
        let signature = sign_payload(&endpoint.secret, body.as_bytes());

        let response = match client::post(&endpoint.url)
            .header("content-type", "application/json")
            .header("x-hookway-signature", signature.as_str())
            .header("x-hookway-event", event.id.to_string().as_str())
            .header("x-hookway-delivery", delivery.id.to_string().as_str())
            .header("x-hookway-attempt", attempt.to_string().as_str())
            .body(body, "application/json")
            .await
        {
            Ok(response) => response,
            Err(error) => {
                let message = format!("request failed: {error}");
                update!(delivery { status: DeliveryStatus::Pending, error: Some(message) }).await?;

                return Err(error.into());
            }
        };

        if response.successful() {
            update!(delivery {
                status: DeliveryStatus::Delivered,
                response_status: Some(response.status().as_u16() as i64),
                error: None,
            })
            .await?;

            return Ok(());
        }

        let message = format!("endpoint responded with {}", response.status());
        update!(delivery {
            status: DeliveryStatus::Pending,
            response_status: Some(response.status().as_u16() as i64),
            error: Some(message.clone()),
        })
        .await?;

        Err(laravel::Error::msg(message))
    }

    async fn failed(self, error: &laravel::Error) -> laravel::Result<()> {
        if let Ok(Some(mut delivery)) = Delivery::find(self.delivery_id).await {
            update!(delivery {
                status: DeliveryStatus::Failed,
                error: Some(error.to_string()),
            })
            .await?;
        }

        Ok(())
    }
}
