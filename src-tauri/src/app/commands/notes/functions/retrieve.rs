use migration::schema::note::{Entity, Model};
use sea_orm::{DatabaseConnection, EntityTrait};

pub async fn retrieve_note(id: String, db: &DatabaseConnection) -> Result<Model, String> {
    let model = Entity::find_by_id(id)
        .one(db)
        .await
        .map_err(|e| e.to_string())?;
    match model {
        Some(res) => Ok(res),
        None => Err("couldn't find the note".to_string()),
    }
}

pub async fn list(db: &DatabaseConnection) -> Result<Vec<Model>, String> {
    let notes = Entity::find()
        .all(db)
        .await
        .map_err(|e| e.to_string())?;
    Ok(notes)
}
