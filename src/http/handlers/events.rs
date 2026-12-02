use laravel::prelude::*;
use serde::Serialize;

use crate::models::{Delivery, Event};

pub async fn index() -> laravel::Result<Json<Vec<Event>>> {
    let events = Event::query().latest(Event::created_at).limit(50).get().await?;

    Ok(Json(events))
}

#[derive(Serialize)]
pub struct EventDetail {
    pub event: Event,
    pub deliveries: Vec<Delivery>,
}

pub async fn show(event: Event) -> laravel::Result<Json<EventDetail>> {
    let deliveries = Delivery::query()
        .filter(Delivery::event_id.eq(event.id))
        .order_by(Delivery::id)
        .get()
        .await?;

    Ok(Json(EventDetail { event, deliveries }))
}
