use migration::schema::note_prop::{ActiveModel, Entity, Model};
use sea_orm::{prelude::*, ActiveValue::Set};
use uuid::Uuid;

use crate::app::commands::note_props::objects::NoteProp;

pub async fn create_note_prop(prop: &NoteProp, db: &DatabaseConnection) -> Result<Model, String> {
    let id = Uuid::new_v4().to_string();
    let model = ActiveModel {
        id: Set(id.clone()),
        note_id: Set(Some(prop.note_id.clone())),
        key: Set(Some(prop.key.clone())),
        value: Set(prop.value.clone()),
        prop_type: Set(Some(prop.prop_type.clone())),
    };
    Entity::insert(model)
        .exec(db)
        .await
        .map_err(|e| e.to_string())?;
    Entity::find_by_id(id)
        .one(db)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Failed to retrieve created prop".to_string())
}
