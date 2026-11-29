use migration::schema::note_prop::{ActiveModel, Entity};
use sea_orm::{prelude::*, ActiveValue::Set};

use crate::app::commands::note_props::objects::NoteProp;

pub async fn update_note_prop(prop: &NoteProp, db: &DatabaseConnection) -> Result<(), String> {
    let model = ActiveModel {
        id: Set(prop.id.clone().unwrap()),
        note_id: Set(Some(prop.note_id.clone())),
        key: Set(Some(prop.key.clone())),
        value: Set(prop.value.clone()),
        prop_type: Set(Some(prop.prop_type.clone())),
    };
    Entity::update(model)
        .exec(db)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}
