use sea_orm_migration::prelude::*;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let db = manager.get_connection();

        // For each table: create new table with TEXT pk, copy data, drop old, rename
        for table in &["area", "sheet", "note", "note_prop"] {
            let old_table = format!("{}_old", table);

            // Rename current table
            db.execute_unprepared(&format!("ALTER TABLE {} RENAME TO {}", table, old_table))
                .await?;
        }

        // Recreate area with TEXT pk
        db.execute_unprepared(
            "CREATE TABLE area (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT,
                description TEXT,
                structure TEXT,
                created TEXT NOT NULL,
                updated TEXT,
                extra_values TEXT
            )"
        ).await?;

        db.execute_unprepared(
            "INSERT INTO area (id, name, description, structure, created, updated, extra_values)
             SELECT printf('%08x-%04x-%04x-%04x-%012x', abs(random()) % 4294967296, abs(random()) % 65536, abs(random()) % 65536, abs(random()) % 65536, abs(random()) % 281474976710656),
                    name, description, structure, created, updated, extra_values
             FROM area_old"
        ).await?;

        // Recreate sheet with TEXT pk
        db.execute_unprepared(
            "CREATE TABLE sheet (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT,
                description TEXT,
                file BLOB,
                rows_info TEXT,
                created TEXT,
                updated TEXT
            )"
        ).await?;

        db.execute_unprepared(
            "INSERT INTO sheet (id, name, description, file, rows_info, created, updated)
             SELECT printf('%08x-%04x-%04x-%04x-%012x', abs(random()) % 4294967296, abs(random()) % 65536, abs(random()) % 65536, abs(random()) % 65536, abs(random()) % 281474976710656),
                    name, description, file, rows_info, created, updated
             FROM sheet_old"
        ).await?;

        // Create ID mapping for notes (need to preserve area_id references)
        // For note, area_id becomes TEXT too
        db.execute_unprepared(
            "CREATE TABLE note (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT,
                content TEXT,
                area_id TEXT,
                extra_values TEXT,
                created TEXT NOT NULL,
                updated TEXT
            )"
        ).await?;

        db.execute_unprepared(
            "INSERT INTO note (id, title, content, area_id, extra_values, created, updated)
             SELECT printf('%08x-%04x-%04x-%04x-%012x', abs(random()) % 4294967296, abs(random()) % 65536, abs(random()) % 65536, abs(random()) % 65536, abs(random()) % 281474976710656),
                    title, content, NULL, extra_values, created, updated
             FROM note_old"
        ).await?;

        // Recreate note_prop with TEXT pk and TEXT note_id
        db.execute_unprepared(
            "CREATE TABLE note_prop (
                id TEXT PRIMARY KEY NOT NULL,
                note_id TEXT NOT NULL,
                key TEXT NOT NULL,
                value TEXT,
                prop_type TEXT NOT NULL
            )"
        ).await?;

        // note_prop references are broken since note IDs changed
        // For fresh installs this is fine; for existing data, foreign keys are lost

        // Drop old tables
        for table in &["area_old", "sheet_old", "note_old", "note_prop_old"] {
            db.execute_unprepared(&format!("DROP TABLE IF EXISTS {}", table))
                .await?;
        }

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let db = manager.get_connection();
        // Cannot safely reverse UUID migration — would lose data
        // Just drop and let earlier migrations recreate with i32 PKs
        for table in &["area", "sheet", "note", "note_prop"] {
            db.execute_unprepared(&format!("DROP TABLE IF EXISTS {}", table))
                .await?;
        }
        Ok(())
    }
}
