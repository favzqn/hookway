use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Endpoint {
    pub id: i64,
    pub name: String,
    pub url: String,
    #[serde(skip_serializing)]
    pub secret: String,
    pub active: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
