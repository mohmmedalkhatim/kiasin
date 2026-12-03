use app::*;
use app::structures::DbConnection;
use app::sync::command::SyncState;
use migration::{self, MigratorTrait};
use std::sync::Arc;
use tauri::{path::BaseDirectory, Manager};
use tokio::sync::Mutex;
mod app;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub async fn run() {
    #[cfg(debug_assertions)]
    let devtools = tauri_plugin_devtools::init();

    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let database_url = app
                .handle()
                .path()
                .resolve("Database\\test.db", BaseDirectory::AppData)
                .unwrap();
            let temp_url = app
                .app_handle()
                .path()
                .resolve("temp\\index.db", BaseDirectory::AppData)
                .unwrap();
            std::fs::create_dir_all(&temp_url.parent().unwrap()).unwrap();
            std::fs::File::create(&temp_url).unwrap();
            if !database_url.exists() {
                std::fs::create_dir_all(database_url.parent().unwrap()).unwrap();
                std::fs::File::create(&database_url).unwrap();
            }

            // Load sync config for encryption key
            let app_handle_tmp = app.handle().clone();
            let sync_cfg = app::sync::config::load_sync_config(&app_handle_tmp);
            let encryption_key = sync_cfg.encryption_key.clone();

            // Rusqlite connection for cr-sqlite sync
            let rusqlite_conn = rusqlite::Connection::open(&database_url)
                .expect("Failed to open rusqlite connection");

            if let Some(ref key) = encryption_key {
                shared::sync::extension::set_encryption_key(&rusqlite_conn, key)
                    .expect("Failed to set encryption key");
            }

            let resource_path = app.path()
                .resolve("resources/crsqlite.so", BaseDirectory::Resource)
                .ok();
            eprintln!("[crsqlite] resource resolve: {:?}, exists: {:?}",
                resource_path, resource_path.as_ref().map(|p| p.exists()));

            let crsqlite_path = resource_path
                .and_then(|p| if p.exists() { Some(p) } else { None })
                .or_else(|| {
                    let dev_path = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR"))
                        .join("resources")
                        .join("crsqlite.so");
                    eprintln!("[crsqlite] dev fallback: {:?}, exists: {}", dev_path, dev_path.exists());
                    if dev_path.exists() { Some(dev_path) } else { None }
                });

            eprintln!("[crsqlite] final path: {:?}", crsqlite_path);

            if let Some(ref ext_path) = crsqlite_path {
                match shared::sync::extension::load_crsqlite(&rusqlite_conn, &ext_path.display().to_string()) {
                    Ok(_) => eprintln!("[crsqlite] loaded successfully"),
                    Err(e) => eprintln!("[crsqlite] FAILED to load: {}", e),
                }
            } else {
                eprintln!("[crsqlite] NO extension path found — sync will not work");
            }

            let rusqlite_arc = Arc::new(Mutex::new(rusqlite_conn));
            let sync_state = Arc::new(SyncState {
                service: Mutex::new(None),
                rusqlite: rusqlite_arc.clone(),
            });
            app.manage(sync_state);

            // SeaORM connection — run migrations first (without cr-sqlite),
            // then reconnect with cr-sqlite for runtime CRUD
            let database = Arc::new(Mutex::new(DbConnection { db: None }));
            let shadow = database.clone();
            let db_path = database_url.display().to_string();
            let sea_enc_key = encryption_key.clone();
            let has_crsqlite = crsqlite_path.is_some();
            let crr_rusqlite = rusqlite_arc.clone();
            let crsqlite_str = crsqlite_path.map(|p| p.display().to_string());

            tauri::async_runtime::spawn(async move {
                // Phase 1: plain connection for migrations
                let migration_db = app::util::database_connection_full(
                    db_path.clone(),
                    sea_enc_key.as_deref(),
                    None,
                ).await;
                let _ = migration::Migrator::up(&migration_db, None).await;
                migration_db.close().await.ok();

                // Phase 2: reconnect with cr-sqlite for runtime use
                let runtime_db = app::util::database_connection_full(
                    db_path,
                    sea_enc_key.as_deref(),
                    crsqlite_str.as_deref(),
                ).await;
                shadow.lock().await.db = Some(runtime_db);

                // Phase 3: mark tables as CRR via rusqlite connection
                eprintln!("[crsqlite] has_crsqlite={}", has_crsqlite);
                if has_crsqlite {
                    let conn = crr_rusqlite.lock().await;
                    match shared::sync::extension::mark_tables_as_crr(&conn) {
                        Ok(_) => eprintln!("[crsqlite] tables marked as CRR successfully"),
                        Err(e) => eprintln!("[crsqlite] FAILED to mark tables as CRR: {}", e),
                    }
                }
            });
            app.manage(database);

            // Auto-connect if previously configured
            let app_handle = app.handle().clone();
            let sync_config = app::sync::config::load_sync_config(&app_handle);
            if sync_config.is_configured() {
                let sync_state_clone: Arc<SyncState> = app.state::<Arc<SyncState>>().inner().clone();
                let api_url = sync_config.api_url.unwrap();
                let api_key = sync_config.api_key.unwrap();
                let site_id = sync_config.site_id.unwrap_or_default();
                let db = sync_state_clone.rusqlite.clone();

                tauri::async_runtime::spawn(async move {
                    let service = app::sync::service::SyncService::start(
                        api_url, api_key, site_id, db, app_handle,
                    );
                    *sync_state_clone.service.lock().await = Some(service);
                });
            }

            Ok(())
        });
    #[cfg(debug_assertions)]
    {
        builder = builder.plugin(devtools);
    }

    builder
        .invoke_handler(tauri::generate_handler![
            window_control,
            areas_control,
            sheets_control,
            notes_control,
            note_props_control,
            sync_control,
            storage_control
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
