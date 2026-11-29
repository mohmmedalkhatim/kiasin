use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Note {
    pub id: Option<String>,
    pub title: Option<String>,
    pub content: Option<String>,
    pub area_id: Option<String>,
    pub extra_values: Option<Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Payload {
    pub command: String,
    pub item: Option<Note>,
    pub ids: Option<Vec<String>>,
    pub id: Option<String>,
}
