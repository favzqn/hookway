use laravel::config::Section;
use laravel::model::create;
use laravel::prelude::*;

use crate::config::webhook::Webhook;
use crate::jobs::DeliverWebhook;
use crate::models::{Delivery, DeliveryStatus, Endpoint, Event};

/// Accepts a JSON payload and queues one delivery per active endpoint.
///
/// Unknown tokens answer 404 so callers can't probe for valid ones.
pub async fn store(
    Params(token): Params<String>,
    config: Section<Webhook>,
    request: Request,
) -> laravel::Result<(StatusCode, Json<serde_json::Value>)> {
    // ponytail: not constant-time; the token is high-entropy and sent over TLS.
    if token != config.ingest_token {
        return Err(laravel::abort(404));
    }

    let payload: serde_json::Value = request.json()?;
    let event = create!(Event { payload }).await?;

    let mut queued = 0;
    for endpoint in Endpoint::all().await?.iter().filter(|endpoint| endpoint.active) {
        let delivery = create!(Delivery {
            event_id: event.id,
            endpoint_id: endpoint.id,
            status: DeliveryStatus::Pending,
            attempts: 0,
            response_status: None,
            error: None,
            last_attempt_at: None,
        })
        .await?;

        DeliverWebhook { delivery_id: delivery.id }.dispatch().await?;
        queued += 1;
    }

    Ok((
        StatusCode::ACCEPTED,
        Json(serde_json::json!({ "event_id": event.id, "deliveries": queued })),
    ))
}
