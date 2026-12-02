use laravel::model::update;
use laravel::prelude::*;

use crate::jobs::DeliverWebhook;
use crate::models::{Delivery, DeliveryStatus};

/// Requeues a delivery from scratch: back to pending with a fresh attempt.
pub async fn replay(mut delivery: Delivery) -> laravel::Result<(StatusCode, Json<serde_json::Value>)> {
    update!(delivery {
        status: DeliveryStatus::Pending,
        attempts: 0,
        response_status: None,
        error: None,
        last_attempt_at: None,
    })
    .await?;

    DeliverWebhook { delivery_id: delivery.id }.dispatch().await?;

    Ok((StatusCode::ACCEPTED, Json(serde_json::json!({ "delivery": delivery.id }))))
}
