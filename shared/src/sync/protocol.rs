use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SyncMessage {
    RequestChanges { since_version: i64 },
    Changes { changes: Vec<Changeset>, sender_site_id: Vec<u8> },
    Ack { version: i64 },
    FullSync,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum CrValue {
    Null,
    Integer(i64),
    Real(f64),
    Text(String),
    Blob(Vec<u8>),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Changeset {
    pub table: String,
    pub pk: Vec<u8>,
    pub cid: String,
    pub val: CrValue,
    pub col_version: i64,
    pub db_version: i64,
    pub site_id: Vec<u8>,
    pub cl: i64,
    pub seq: i64,
}
