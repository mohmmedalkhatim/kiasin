pub mod functions;
pub mod objects;
use functions::retrieve_note;
use migration::schema::note::Model;
use objects::Payload;
use std::sync::Arc;
use tauri::{ipc::Channel, State};
use tokio::sync::Mutex;

use crate::app::structures::DbConnection;

#[tauri::command]
pub async fn notes_control(
    payload: Payload,
    db: State<'_, Arc<Mutex<DbConnection>>>,
    channel: Channel<Vec<Model>>,
) -> Result<(), String> {
    let db = db.lock().await.db.clone().unwrap();
    match payload.command.as_str() {
        "create" => {
            let note = functions::create_note(&db).await?;
            let _ = channel.send(note);
            Ok(())
        }
        "retrieve" => match payload.id {
            Some(id) => {
                let v = retrieve_note(id, &db).await?;
                let _ = channel.send(vec![v]);
                Ok(())
            }
            None => Err("you didn't add a payload id".to_string()),
        },
        "update" => match payload.item {
            Some(item) => {
                let _ = functions::update_note(&item, &db).await?;
                Ok(())
            }
            None => Err("you didn't add a payload item".to_string()),
        },
        "delete" => match payload.id {
            Some(id) => {
                let _ = functions::delete_note(id, &db).await?;
                let _ = channel.send(Vec::new());
                Ok(())
            }
            None => Err("you didn't add a payload id".to_string()),
        },
        "list" => {
            let list = functions::list(&db).await?;
            let _ = channel.send(list);
            Ok(())
        }
        "find_by_ids" => match payload.ids {
            Some(list) => {
                let mut res: Vec<Model> = Vec::new();
                for item in list {
                    let v = retrieve_note(item, &db).await?;
                    res.push(v);
                }
                let _ = channel.send(res);
                Ok(())
            }
            None => Err("you have to add an ids list".to_string()),
        },
        _ => Err("Invalid payload command".to_string()),
    }
}
