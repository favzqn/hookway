use laravel::prelude::*;

use crate::http::handlers::{dashboard, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", dashboard::show);
    route.get("/welcome", welcome::show);

    route.fallback(async || laravel::abort(404));
}
