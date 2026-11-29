pub mod functions;
pub mod objects;
use functions::{create_note_prop, delete_note_prop, list_by_note_id, update_note_prop};
use migration::schema::note_prop::Model;
use objects::Payload;
use std::sync::Arc;
use tauri::{ipc::Channel, State};
use tokio::sync::Mutex;

use crate::app::structures::DbConnection;

#[tauri::command]
pub async fn note_props_control(
    payload: Payload,
    db: State<'_, Arc<Mutex<DbConnection>>>,
    channel: Channel<Vec<Model>>,
) -> Result<(), String> {
    let db = db.lock().await.db.clone().unwrap();
    match payload.command.as_str() {
        "create" => match payload.item {
            Some(item) => {
                let prop = create_note_prop(&item, &db).await?;
                let _ = channel.send(vec![prop]);
                Ok(())
            }
            None => Err("missing payload item".to_string()),
        },
        "update" => match payload.item {
            Some(item) => {
                update_note_prop(&item, &db).await?;
                Ok(())
            }
            None => Err("missing payload item".to_string()),
        },
        "delete" => match payload.id {
            Some(id) => {
                delete_note_prop(id, &db).await?;
                let _ = channel.send(Vec::new());
                Ok(())
            }
            None => Err("missing payload id".to_string()),
        },
        "list" => match payload.note_id {
            Some(note_id) => {
                let list = list_by_note_id(note_id, &db).await?;
                let _ = channel.send(list);
                Ok(())
            }
            None => Err("missing payload note_id".to_string()),
        },
        _ => Err("Invalid payload command".to_string()),
    }
}
