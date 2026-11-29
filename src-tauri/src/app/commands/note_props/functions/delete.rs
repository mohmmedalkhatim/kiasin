use migration::schema::note_prop::Entity;
use sea_orm::prelude::*;

pub async fn delete_note_prop(id: String, db: &DatabaseConnection) -> Result<(), String> {
    Entity::delete_by_id(id)
        .exec(db)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}
