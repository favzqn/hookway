use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::{deliveries, endpoints, events, ingest};

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));

    route.post("/ingest/{token}", ingest::store);

    route.post("/endpoints", endpoints::store);
    route.get("/endpoints", endpoints::index);

    route.get("/events", events::index);
    route.get("/events/{event}", events::show);

    route.post("/deliveries/{delivery}/replay", deliveries::replay);
}
