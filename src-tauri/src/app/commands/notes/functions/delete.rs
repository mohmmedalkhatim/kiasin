use migration::schema::note::Entity;
use sea_orm::{DatabaseConnection, EntityTrait};

pub async fn delete_note(id: String, db: &DatabaseConnection) -> Result<(), String> {
    Entity::delete_by_id(id)
        .exec(db)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}
