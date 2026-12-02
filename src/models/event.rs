use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Event {
    pub id: i64,
    pub payload: serde_json::Value,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
