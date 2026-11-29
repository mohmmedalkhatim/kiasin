use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NoteProp {
    pub id: Option<String>,
    pub note_id: String,
    pub key: String,
    pub value: Option<String>,
    pub prop_type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Payload {
    pub command: String,
    pub item: Option<NoteProp>,
    pub note_id: Option<String>,
    pub id: Option<String>,
}
