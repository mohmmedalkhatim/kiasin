use tauri::{command, AppHandle};
use tauri_plugin_store::StoreExt;
use serde::Deserialize;

use crate::app::sync::config;

const STORAGE_STORE: &str = "storage_config.json";

#[derive(Deserialize)]
pub struct StoragePayload {
    pub command: String,
    pub file_path: Option<String>,
    pub file_name: Option<String>,
    pub file_data: Option<String>,
    pub key: Option<String>,
    pub api_url: Option<String>,
    pub email: Option<String>,
    pub password: Option<String>,
}

fn get_server_config(app: &AppHandle) -> Result<(String, String), String> {
    // Try storage-specific config first
    if let Ok(store) = app.store(STORAGE_STORE) {
        let url: Option<String> = store.get("api_url").and_then(|v| serde_json::from_value(v).ok());
        let token: Option<String> = store.get("token").and_then(|v| serde_json::from_value(v).ok());
        if let (Some(u), Some(t)) = (url, token) {
            return Ok((u, t));
        }
    }

    // Fall back to sync config
    let cfg = config::load_sync_config(app);
    let api_url = cfg.api_url.ok_or("Not connected. Use storage connect first.")?;
    let token = cfg.api_key.ok_or("Not authenticated. Use storage connect first.")?;
    Ok((api_url, token))
}

fn save_storage_config(app: &AppHandle, api_url: &str, token: &str) {
    if let Ok(store) = app.store(STORAGE_STORE) {
        store.set("api_url", serde_json::json!(api_url));
        store.set("token", serde_json::json!(token));
    }
}

#[command]
pub async fn storage_control(
    app: AppHandle,
    payload: StoragePayload,
) -> Result<serde_json::Value, String> {
    match payload.command.as_str() {
        "connect" => {
            let api_url = payload.api_url.ok_or("missing api_url")?;
            let email = payload.email.ok_or("missing email")?;
            let password = payload.password.ok_or("missing password")?;

            let client = reqwest::Client::new();
            let res = client
                .post(format!("{}/api/auth/login", api_url))
                .json(&serde_json::json!({ "email": email, "password": password }))
                .send()
                .await
                .map_err(|e| format!("Connection failed: {}", e))?;

            if !res.status().is_success() {
                return Err("Login failed — check credentials".into());
            }

            let body: serde_json::Value = res.json().await.map_err(|e| e.to_string())?;
            let token = body["token"].as_str().ok_or("No token in response")?.to_string();

            save_storage_config(&app, &api_url, &token);

            Ok(serde_json::json!({ "status": "connected", "api_url": api_url }))
        }
        "disconnect" => {
            if let Ok(store) = app.store(STORAGE_STORE) {
                store.clear();
            }
            Ok(serde_json::json!({ "status": "disconnected" }))
        }
        "upload" => {
            let (api_url, token) = get_server_config(&app)?;

            let file_data = if let Some(b64) = payload.file_data {
                use base64::Engine;
                base64::engine::general_purpose::STANDARD.decode(&b64)
                    .map_err(|e| format!("Invalid base64: {}", e))?
            } else if let Some(ref path) = payload.file_path {
                tokio::fs::read(path).await
                    .map_err(|e| format!("Failed to read file: {}", e))?
            } else {
                return Err("missing file_data or file_path".into());
            };

            let file_name = payload.file_name
                .or_else(|| {
                    payload.file_path.as_ref().and_then(|p|
                        std::path::Path::new(p)
                            .file_name()
                            .map(|n| n.to_string_lossy().to_string())
                    )
                })
                .unwrap_or_else(|| "file".into());

            let mime = match std::path::Path::new(&file_name)
                .extension()
                .and_then(|e| e.to_str())
                .map(|e| e.to_lowercase())
                .as_deref()
            {
                Some("png") => "image/png",
                Some("jpg" | "jpeg") => "image/jpeg",
                Some("gif") => "image/gif",
                Some("webp") => "image/webp",
                Some("svg") => "image/svg+xml",
                Some("pdf") => "application/pdf",
                Some("json") => "application/json",
                Some("csv") => "text/csv",
                Some("txt") => "text/plain",
                Some("html" | "htm") => "text/html",
                Some("mp4") => "video/mp4",
                Some("mp3") => "audio/mpeg",
                Some("zip") => "application/zip",
                Some("xlsx") => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                Some("docx") => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                _ => "application/octet-stream",
            }.to_string();

            let part = reqwest::multipart::Part::bytes(file_data)
                .file_name(file_name)
                .mime_str(&mime)
                .map_err(|e| e.to_string())?;

            let form = reqwest::multipart::Form::new().part("file", part);

            let client = reqwest::Client::new();
            let res = client
                .post(format!("{}/api/storage/upload", api_url))
                .bearer_auth(&token)
                .multipart(form)
                .send()
                .await
                .map_err(|e| format!("Upload failed: {}", e))?;

            if !res.status().is_success() {
                let status = res.status();
                let body = res.text().await.unwrap_or_default();
                return Err(format!("Upload failed ({}): {}", status, body));
            }

            let result: serde_json::Value = res.json().await
                .map_err(|e| format!("Failed to parse response: {}", e))?;

            Ok(result)
        }
        "list" => {
            let (api_url, token) = get_server_config(&app)?;
            let client = reqwest::Client::new();
            let res = client
                .get(format!("{}/api/storage/files", api_url))
                .bearer_auth(&token)
                .send()
                .await
                .map_err(|e| e.to_string())?;

            if !res.status().is_success() {
                return Err("Failed to list files".into());
            }

            let files: serde_json::Value = res.json().await
                .map_err(|e| e.to_string())?;
            Ok(files)
        }
        "delete" => {
            let (api_url, token) = get_server_config(&app)?;
            let key = payload.key.ok_or("missing key")?;
            let client = reqwest::Client::new();
            let res = client
                .delete(format!("{}/api/storage/files/{}", api_url, key))
                .bearer_auth(&token)
                .send()
                .await
                .map_err(|e| e.to_string())?;

            if !res.status().is_success() {
                return Err("Failed to delete file".into());
            }

            Ok(serde_json::json!({ "deleted": key }))
        }
        "download_url" => {
            let (api_url, _token) = get_server_config(&app)?;
            let key = payload.key.ok_or("missing key")?;
            Ok(serde_json::json!({
                "url": format!("{}/api/storage/files/{}", api_url, key)
            }))
        }
        "status" => {
            let connected = get_server_config(&app).is_ok();
            let url = if let Ok(store) = app.store(STORAGE_STORE) {
                store.get("api_url").and_then(|v| v.as_str().map(|s| s.to_string()))
            } else {
                None
            };
            Ok(serde_json::json!({
                "connected": connected,
                "api_url": url,
            }))
        }
        _ => Err(format!("Unknown storage command: {}", payload.command)),
    }
}
