use crate::app::commands::sheets::objects::Sheet;
use base64::prelude::*;
use migration::schema::sheet::{ActiveModel, Entity, Model};
use sea_orm::{ActiveValue::Set, DatabaseConnection, EntityTrait};
use uuid::Uuid;

pub async fn create_sheet(db: &DatabaseConnection, data: Sheet) -> Result<Model, String> {
    match data.file {
        Some(item) => {
            let file = BASE64_STANDARD.decode(item).map_err(|err| err.to_string())?;
            let id = Uuid::new_v4().to_string();
            let active = ActiveModel {
                id: Set(id.clone()),
                name: Set(data.name),
                description: Set(data.description),
                file: Set(Some(file)),
                ..Default::default()
            };
            Entity::insert(active)
                .exec(db)
                .await
                .map_err(|err| err.to_string())?;
            let model = Entity::find_by_id(&id)
                .one(db)
                .await
                .map_err(|err| err.to_string())?;
            match model {
                Some(model) => Ok(model),
                None => Err("there is a problem getting the model".to_string()),
            }
        }
        None => Err("there no file prop".to_string()),
    }
}
