use chrono::Local;
use migration::schema::area::{ActiveModel, Entity, Model};
use sea_orm::{prelude::*, ActiveValue::Set};
use serde_json::json;
use uuid::Uuid;

use super::retrieve_area;

pub async fn create_area(db: &DatabaseConnection) -> Result<Vec<Model>, String> {
    let date = Local::now().naive_local().date();
    let id = Uuid::new_v4().to_string();
    let model = ActiveModel {
        id: Set(id.clone()),
        name: Set(Some("New Area".to_string())),
        description: Set(None),
        structure: Set(Some(json!({"cards":[],"dense":false}))),
        created: Set(Some(date)),
        ..Default::default()
    };
    Entity::insert(model)
        .exec(db)
        .await
        .map_err(|e| e.to_string())?;
    let area = retrieve_area(id, db).await?;

    Ok(vec![area])
}
