use sea_orm_migration::prelude::*;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let db = manager.get_connection();

        // area: make `created` nullable
        db.execute_unprepared(
            "CREATE TABLE area_new (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT,
                description TEXT,
                structure TEXT,
                created TEXT,
                updated TEXT,
                extra_values TEXT
            )"
        ).await?;
        db.execute_unprepared("INSERT INTO area_new SELECT * FROM area").await?;
        db.execute_unprepared("DROP TABLE area").await?;
        db.execute_unprepared("ALTER TABLE area_new RENAME TO area").await?;

        // note: make `created` nullable
        db.execute_unprepared(
            "CREATE TABLE note_new (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT,
                content TEXT,
                area_id TEXT,
                extra_values TEXT,
                created TEXT,
                updated TEXT
            )"
        ).await?;
        db.execute_unprepared("INSERT INTO note_new SELECT * FROM note").await?;
        db.execute_unprepared("DROP TABLE note").await?;
        db.execute_unprepared("ALTER TABLE note_new RENAME TO note").await?;

        // note_prop: make note_id, key, prop_type nullable
        db.execute_unprepared(
            "CREATE TABLE note_prop_new (
                id TEXT PRIMARY KEY NOT NULL,
                note_id TEXT,
                key TEXT,
                value TEXT,
                prop_type TEXT
            )"
        ).await?;
        db.execute_unprepared("INSERT INTO note_prop_new SELECT * FROM note_prop").await?;
        db.execute_unprepared("DROP TABLE note_prop").await?;
        db.execute_unprepared("ALTER TABLE note_prop_new RENAME TO note_prop").await?;

        Ok(())
    }

    async fn down(&self, _manager: &SchemaManager) -> Result<(), DbErr> {
        Ok(())
    }
}
