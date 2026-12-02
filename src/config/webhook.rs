use laravel::config::Section;

/// Application settings that come from the environment.
#[derive(Debug, Clone, Section)]
pub struct Webhook {
    /// Shared token senders must include in the ingest URL.
    #[env("INGEST_TOKEN", required)]
    pub ingest_token: String,
}