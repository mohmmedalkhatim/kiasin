use sea_orm::DatabaseConnection;
use sea_orm::sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use std::str::FromStr;

pub async fn database_connection_full(
    path: String,
    _encryption_key: Option<&str>,
    crsqlite_ext: Option<&str>,
) -> DatabaseConnection {
    let mut opts = SqliteConnectOptions::from_str(&format!("sqlite://{}?mode=rwc", path))
        .expect("Failed to parse SQLite URL");

    if let Some(ext) = crsqlite_ext {
        opts = unsafe { opts.extension(ext.to_string()) };
    }

    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(opts)
        .await
        .expect("Failed to connect to SQLite");

    pool.into()
}
