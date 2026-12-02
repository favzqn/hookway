use laravel::model::create;
use laravel::prelude::*;

use crate::models::Endpoint;

#[laravel::input(fills = Endpoint)]
#[validate(anyone)]
pub struct StoreEndpoint {
    #[validate(required, max_length(255))]
    pub name: String,
    #[validate(required, url)]
    pub url: String,
}

pub async fn store(Valid(input): Valid<StoreEndpoint>) -> laravel::Result<(StatusCode, Json<serde_json::Value>)> {
    let secret = format!("whsec_{}", laravel::str::random(40));
    let endpoint = create!(Endpoint {
        secret: secret.clone(),
        active: true,
        ..input
    })
    .await?;

    // The secret is shown once, here, so the sender can sign its payloads.
    Ok((
        StatusCode::CREATED,
        Json(serde_json::json!({
            "id": endpoint.id,
            "name": endpoint.name,
            "url": endpoint.url,
            "active": endpoint.active,
            "secret": secret,
        })),
    ))
}

pub async fn index() -> laravel::Result<Json<Vec<Endpoint>>> {
    Ok(Json(Endpoint::all().await?))
}
