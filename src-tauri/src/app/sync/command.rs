use std::sync::Arc;
use tauri::{command, AppHandle, State};
use tokio::sync::Mutex;
use serde::Serialize;

use super::config;
use super::service::SyncService;

pub struct SyncState {
    pub service: Mutex<Option<SyncService>>,
    pub rusqlite: Arc<Mutex<rusqlite::Connection>>,
}

#[derive(Serialize)]
pub struct SyncStatus {
    pub connected: bool,
    pub configured: bool,
    pub api_url: Option<String>,
}

#[command]
pub async fn sync_control(
    app: AppHandle,
    state: State<'_, Arc<SyncState>>,
    payload: serde_json::Value,
) -> Result<serde_json::Value, String> {
    let command = payload["command"].as_str().unwrap_or("");

    match command {
        "connect" => {
            let api_url = payload["api_url"].as_str().ok_or("missing api_url")?.to_string();
            let email = payload["email"].as_str().ok_or("missing email")?.to_string();
            let password = payload["password"].as_str().ok_or("missing password")?.to_string();

            // Login to get token + encryption key
            let client = reqwest::Client::new();
            let res = client
                .post(format!("{}/api/auth/login", api_url))
                .json(&serde_json::json!({ "email": email, "password": password }))
                .send()
                .await
                .map_err(|e| e.to_string())?;

            if !res.status().is_success() {
                return Err("Login failed".into());
            }

            let body: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;
            let token = body["token"].as_str().ok_or("missing token")?.to_string();
            let encryption_key = body["encryption_key"].as_str().map(|s| s.to_string());

            // Generate site_id if not exists
            let mut cfg = config::load_sync_config(&app);
            if cfg.site_id.is_none() {
                cfg.site_id = Some(uuid::Uuid::new_v4().as_bytes().to_vec());
            }
            cfg.api_url = Some(api_url.clone());
            cfg.api_key = Some(token.clone());
            cfg.encryption_key = encryption_key;
            config::save_sync_config(&app, &cfg);

            // Start sync service
            let site_id = cfg.site_id.unwrap();
            let service = SyncService::start(
                api_url,
                token,
                site_id,
                state.rusqlite.clone(),
                app.clone(),
            );

            *state.service.lock().await = Some(service);

            Ok(serde_json::json!({ "status": "connected" }))
        }
        "disconnect" => {
            if let Some(service) = state.service.lock().await.take() {
                service.stop();
            }
            config::clear_sync_config(&app);
            Ok(serde_json::json!({ "status": "disconnected" }))
        }
        "status" => {
            let cfg = config::load_sync_config(&app);
            let connected = match &*state.service.lock().await {
                Some(s) => *s.is_connected.lock().await,
                None => false,
            };
            Ok(serde_json::to_value(SyncStatus {
                connected,
                configured: cfg.is_configured(),
                api_url: cfg.api_url,
            }).unwrap())
        }
        "push" => {
            if let Some(service) = &*state.service.lock().await {
                service.push_now();
            }
            Ok(serde_json::json!({ "status": "push_requested" }))
        }
        _ => Err(format!("Unknown sync command: {}", command)),
    }
}
