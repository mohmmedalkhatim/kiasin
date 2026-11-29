use migration::schema::note_prop::{Column, Entity, Model};
use sea_orm::prelude::*;

pub async fn list_by_note_id(note_id: String, db: &DatabaseConnection) -> Result<Vec<Model>, String> {
    Entity::find()
        .filter(Column::NoteId.eq(note_id))
        .all(db)
        .await
        .map_err(|e| e.to_string())
}
