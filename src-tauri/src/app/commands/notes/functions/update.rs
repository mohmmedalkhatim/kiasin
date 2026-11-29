use migration::schema::note::{ActiveModel, Entity};
use sea_orm::{prelude::*, ActiveValue::Set};

use crate::app::commands::notes::objects::Note;

pub async fn update_note(note: &Note, db: &DatabaseConnection) -> Result<(), String> {
    let model = ActiveModel {
        id: Set(note.id.clone().unwrap()),
        title: Set(note.title.clone()),
        content: Set(note.content.clone()),
        area_id: Set(note.area_id.clone()),
        extra_values: Set(note.extra_values.clone()),
        ..Default::default()
    };
    Entity::update(model)
        .exec(db)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}
