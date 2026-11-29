use serde::{Deserialize, Serialize};
use tauri_plugin_store::StoreExt;
use tauri::AppHandle;

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SyncConfig {
    pub api_url: Option<String>,
    pub api_key: Option<String>,
    pub site_id: Option<Vec<u8>>,
    pub encryption_key: Option<String>,
}

impl SyncConfig {
    pub fn is_configured(&self) -> bool {
        self.api_url.is_some() && self.api_key.is_some()
    }
}

pub fn load_sync_config(app: &AppHandle) -> SyncConfig {
    let store = match app.store("sync_config.json") {
        Ok(s) => s,
        Err(_) => return SyncConfig::default(),
    };

    SyncConfig {
        api_url: store.get("api_url").and_then(|v| serde_json::from_value(v).ok()),
        api_key: store.get("api_key").and_then(|v| serde_json::from_value(v).ok()),
        site_id: store.get("site_id").and_then(|v| serde_json::from_value(v).ok()),
        encryption_key: store.get("encryption_key").and_then(|v| serde_json::from_value(v).ok()),
    }
}

pub fn save_sync_config(app: &AppHandle, config: &SyncConfig) {
    let store = match app.store("sync_config.json") {
        Ok(s) => s,
        Err(_) => return,
    };

    if let Some(ref url) = config.api_url {
        store.set("api_url", serde_json::json!(url));
    }
    if let Some(ref key) = config.api_key {
        store.set("api_key", serde_json::json!(key));
    }
    if let Some(ref site_id) = config.site_id {
        store.set("site_id", serde_json::json!(site_id));
    }
    if let Some(ref enc_key) = config.encryption_key {
        store.set("encryption_key", serde_json::json!(enc_key));
    }
}

pub fn clear_sync_config(app: &AppHandle) {
    if let Ok(store) = app.store("sync_config.json") {
        store.clear();
    }
}
