use std::sync::Arc;
use std::sync::atomic::{AtomicI64, Ordering};
use tokio::sync::Mutex;
use futures_util::{SinkExt, StreamExt};
use tokio_tungstenite::{connect_async, tungstenite::Message};
use tauri::Emitter;
use shared::sync::protocol::SyncMessage;
use shared::sync::extension;

pub struct SyncService {
    pub is_connected: Arc<Mutex<bool>>,
    cancel: tokio::sync::watch::Sender<bool>,
    notify: Arc<tokio::sync::Notify>,
}

impl SyncService {
    pub fn start(
        api_url: String,
        api_key: String,
        site_id: Vec<u8>,
        db: Arc<Mutex<rusqlite::Connection>>,
        app_handle: tauri::AppHandle,
    ) -> Self {
        let (cancel_tx, cancel_rx) = tokio::sync::watch::channel(false);
        let is_connected = Arc::new(Mutex::new(false));
        let connected = is_connected.clone();
        let notify = Arc::new(tokio::sync::Notify::new());
        let notify_clone = notify.clone();

        tokio::spawn(async move {
            sync_loop(api_url, api_key, site_id, db, connected, cancel_rx, app_handle, notify_clone).await;
        });

        Self { is_connected, cancel: cancel_tx, notify }
    }

    pub fn stop(&self) {
        let _ = self.cancel.send(true);
    }

    pub fn push_now(&self) {
        self.notify.notify_one();
    }
}

async fn sync_loop(
    api_url: String,
    api_key: String,
    site_id: Vec<u8>,
    db: Arc<Mutex<rusqlite::Connection>>,
    is_connected: Arc<Mutex<bool>>,
    mut cancel: tokio::sync::watch::Receiver<bool>,
    app_handle: tauri::AppHandle,
    change_notify: Arc<tokio::sync::Notify>,
) {
    let ws_url = api_url
        .replace("http://", "ws://")
        .replace("https://", "wss://");
    let ws_url = format!("{}/ws/sync", ws_url);

    let last_pushed = Arc::new(AtomicI64::new(0));
    let mut backoff_secs: u64 = 5;

    loop {
        if *cancel.borrow() { break; }

        let version = {
            let conn = db.lock().await;
            extension::get_db_version(&conn).unwrap_or(0)
        };
        // Don't store version yet — let the push loop pick up all local changes first
        last_pushed.store(0, Ordering::Relaxed);

        let init_msg = serde_json::json!({
            "token": api_key,
            "site_id": site_id,
            "since_version": version,
        });

        match connect_async(&ws_url).await {
            Ok((ws_stream, _)) => {
                *is_connected.lock().await = true;
                backoff_secs = 5;
                let _ = app_handle.emit("sync:connected", true);

                let (mut sender, mut receiver) = ws_stream.split();
                let _ = sender.send(Message::Text(init_msg.to_string().into())).await;

                let sender = Arc::new(Mutex::new(sender));
                let db_clone = db.clone();
                let app_clone = app_handle.clone();

                // Task: push local changes every 500ms
                let push_sender = sender.clone();
                let push_db = db.clone();
                let push_site_id = site_id.clone();
                let push_last = last_pushed.clone();
                let mut push_cancel = cancel.clone();

                let push_notify = change_notify.clone();
                let push_task = tokio::spawn(async move {
                    let mut interval = tokio::time::interval(std::time::Duration::from_secs(5));

                    let try_push = |push_db: &Arc<Mutex<rusqlite::Connection>>,
                                    push_last: &Arc<AtomicI64>,
                                    push_site_id: &[u8],
                                    push_sender: &Arc<Mutex<futures_util::stream::SplitSink<
                                        tokio_tungstenite::WebSocketStream<tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>>,
                                        Message,
                                    >>>| {
                        let db = push_db.clone();
                        let last_ref = push_last.clone();
                        let site = push_site_id.to_vec();
                        let sender = push_sender.clone();
                        async move {
                            let conn = db.lock().await;
                            let current = extension::get_db_version(&conn).unwrap_or(0);
                            let last = last_ref.load(Ordering::Relaxed);
                            if current > last {
                                if let Ok(changes) = extension::get_changes_since(&conn, last) {
                                    if !changes.is_empty() {
                                        let msg = SyncMessage::Changes {
                                            changes,
                                            sender_site_id: site,
                                        };
                                        let text = serde_json::to_string(&msg).unwrap_or_default();
                                        let mut s = sender.lock().await;
                                        let _ = s.send(Message::Text(text.into())).await;
                                    }
                                }
                                last_ref.store(current, Ordering::Relaxed);
                            }
                        }
                    };

                    loop {
                        tokio::select! {
                            _ = interval.tick() => {
                                try_push(&push_db, &push_last, &push_site_id, &push_sender).await;
                            }
                            _ = push_notify.notified() => {
                                try_push(&push_db, &push_last, &push_site_id, &push_sender).await;
                            }
                            _ = push_cancel.changed() => {
                                if *push_cancel.borrow() { break; }
                            }
                        }
                    }
                });

                // Task: receive remote changes
                let recv_done = loop {
                    tokio::select! {
                        msg = receiver.next() => {
                            match msg {
                                Some(Ok(Message::Text(text))) => {
                                    if let Ok(sync_msg) = serde_json::from_str::<SyncMessage>(&text) {
                                        match sync_msg {
                                            SyncMessage::Changes { changes, .. } => {
                                                let conn = db_clone.lock().await;
                                                if let Err(e) = extension::apply_changes(&conn, &changes) {
                                                    eprintln!("Failed to apply remote changes: {}", e);
                                                }
                                                drop(conn);
                                                let _ = app_clone.emit("sync:changes-applied", true);
                                            }
                                            SyncMessage::Ack { version } => {
                                                let _ = app_clone.emit("sync:ack", version);
                                            }
                                            _ => {}
                                        }
                                    }
                                }
                                Some(Ok(Message::Close(_))) | None => break true,
                                _ => {}
                            }
                        }
                        _ = cancel.changed() => {
                            if *cancel.borrow() {
                                let mut s = sender.lock().await;
                                let _ = s.close().await;
                                break false;
                            }
                        }
                    }
                };

                push_task.abort();
                *is_connected.lock().await = false;
                let _ = app_handle.emit("sync:disconnected", true);

                if !recv_done { break; }
            }
            Err(e) => {
                eprintln!("WebSocket connection failed: {}", e);
            }
        }

        if *cancel.borrow() { break; }
        tokio::time::sleep(std::time::Duration::from_secs(backoff_secs)).await;
        backoff_secs = (backoff_secs * 2).min(60);
    }
}
