use app::jobs::sign_payload;
use laravel::testing::prelude::*;

#[laravel::test]
async fn ingest_with_an_unknown_token_is_not_found(app: Application) {
    app.post("/api/ingest/wrong-token")
        .json(json!({ "hello": "world" }))
        .await
        .assert_not_found();
}

#[laravel::test]
async fn ingest_accepts_valid_json_and_queues_one_delivery_per_endpoint(app: Application) {
    app.post("/api/endpoints")
        .json(json!({ "name": "Receiver", "url": "https://example.com/hook" }))
        .await
        .assert_created();

    app.post("/api/ingest/test-ingest-token")
        .json(json!({ "order": { "id": 1 } }))
        .await
        .assert_accepted()
        .assert_json_path("deliveries", 1);

    app.get("/api/events").await.assert_ok().assert_json_path("0.payload.order.id", 1);
}

#[laravel::test]
async fn endpoints_reject_an_invalid_url(app: Application) {
    app.post("/api/endpoints")
        .json(json!({ "name": "Bad", "url": "not-a-url" }))
        .await
        .assert_invalid(&["url"]);
}

#[laravel::test]
async fn a_delivery_can_be_replayed(app: Application) {
    app.post("/api/endpoints")
        .json(json!({ "name": "Receiver", "url": "https://example.com/hook" }))
        .await
        .assert_created();

    app.post("/api/ingest/test-ingest-token")
        .json(json!({ "ping": true }))
        .await
        .assert_accepted();

    let response = app.get("/api/events/1").await;
    response.assert_ok();
    let text = response.text();
    let body: serde_json::Value = serde_json::from_str(&text).expect("event detail is JSON");
    let delivery_id = body["deliveries"][0]["id"].as_i64().expect("delivery id");

    app.post(format!("/api/deliveries/{delivery_id}/replay").as_str())
        .await
        .assert_accepted();
}

/// The receiver verifies this signature, so it must never change silently.
#[test]
fn sign_payload_matches_the_hmac_sha256_vector() {
    let signature = sign_payload("key", b"The quick brown fox jumps over the lazy dog");

    assert_eq!(
        signature,
        "sha256=f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8"
    );
}