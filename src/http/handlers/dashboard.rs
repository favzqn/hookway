use laravel::inertia::{self, Page, props};

use crate::models::{Delivery, Endpoint, Event};

pub async fn show() -> laravel::Result<Page> {
    let endpoints = Endpoint::all().await?;
    let deliveries = Delivery::query().latest(Delivery::created_at).limit(25).get().await?;
    let events = Event::query().latest(Event::created_at).limit(10).get().await?;

    Ok(inertia::render("Dashboard", props! { endpoints, deliveries, events }))
}
