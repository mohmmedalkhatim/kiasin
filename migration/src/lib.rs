pub use sea_orm_migration::prelude::*;
mod migration_2026;
mod m20261120_add_note;
mod m20261123_add_note_prop;
mod m20261127_uuid_primary_keys;
mod m20261129_nullable_for_crr;
pub mod schema;

pub struct Migrator;

#[async_trait::async_trait]
impl MigratorTrait for Migrator {
    fn migrations() -> Vec<Box<dyn MigrationTrait>> {
        vec![
            Box::new(migration_2026::Migration),
            Box::new(m20261120_add_note::Migration),
            Box::new(m20261123_add_note_prop::Migration),
            Box::new(m20261127_uuid_primary_keys::Migration),
            Box::new(m20261129_nullable_for_crr::Migration),
        ]
    }
}
