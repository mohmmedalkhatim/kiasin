use chrono::Local;
use migration::schema::note::{ActiveModel, Entity, Model};
use sea_orm::{prelude::*, ActiveValue::Set};
use uuid::Uuid;

use super::retrieve_note;

pub async fn create_note(db: &DatabaseConnection) -> Result<Vec<Model>, String> {
    let date = Local::now().naive_local().date();
    let id = Uuid::new_v4().to_string();
    let model = ActiveModel {
        id: Set(id.clone()),
        title: Set(Some("New Note".to_string())),
        content: Set(None),
        area_id: Set(None),
        extra_values: Set(None),
        created: Set(Some(date)),
        ..Default::default()
    };
    Entity::insert(model)
        .exec(db)
        .await
        .map_err(|e| e.to_string())?;
    let note = retrieve_note(id, db).await?;
    Ok(vec![note])
}
