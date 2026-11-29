use rusqlite::Connection;
use rusqlite::types::Value;
use super::protocol::{Changeset, CrValue};

const CRR_TABLES: &[&str] = &["area", "sheet", "note", "note_prop"];

pub fn bundled_extension_path() -> Option<&'static str> {
    option_env!("CRSQLITE_EXT_PATH")
}

pub fn set_encryption_key(conn: &Connection, key: &str) -> Result<(), rusqlite::Error> {
    conn.pragma_update(None, "key", key)?;
    Ok(())
}

pub fn load_crsqlite(conn: &Connection, extension_path: &str) -> Result<(), rusqlite::Error> {
    unsafe {
        conn.load_extension(extension_path, None)?;
    }
    Ok(())
}

pub fn mark_tables_as_crr(conn: &Connection) -> Result<(), rusqlite::Error> {
    for table in CRR_TABLES {
        conn.execute_batch(&format!("SELECT crsql_as_crr('{}');", table))?;
    }
    Ok(())
}

pub fn get_site_id(conn: &Connection) -> Result<Vec<u8>, rusqlite::Error> {
    conn.query_row("SELECT crsql_site_id()", [], |row| row.get(0))
}

pub fn get_db_version(conn: &Connection) -> Result<i64, rusqlite::Error> {
    conn.query_row("SELECT crsql_db_version()", [], |row| row.get(0))
}

fn value_to_crvalue(v: Value) -> CrValue {
    match v {
        Value::Null => CrValue::Null,
        Value::Integer(i) => CrValue::Integer(i),
        Value::Real(f) => CrValue::Real(f),
        Value::Text(s) => CrValue::Text(s),
        Value::Blob(b) => CrValue::Blob(b),
    }
}

fn crvalue_to_value(v: &CrValue) -> Value {
    match v {
        CrValue::Null => Value::Null,
        CrValue::Integer(i) => Value::Integer(*i),
        CrValue::Real(f) => Value::Real(*f),
        CrValue::Text(s) => Value::Text(s.clone()),
        CrValue::Blob(b) => Value::Blob(b.clone()),
    }
}

pub fn get_changes_since(conn: &Connection, version: i64) -> Result<Vec<Changeset>, rusqlite::Error> {
    let mut stmt = conn.prepare(
        "SELECT [table], [pk], [cid], [val], [col_version], [db_version], [site_id], [cl], [seq] \
         FROM crsql_changes WHERE db_version > ?"
    )?;

    let rows = stmt.query_map([version], |row| {
        Ok(Changeset {
            table: row.get(0)?,
            pk: row.get(1)?,
            cid: row.get(2)?,
            val: value_to_crvalue(row.get::<_, Value>(3)?),
            col_version: row.get(4)?,
            db_version: row.get(5)?,
            site_id: row.get(6)?,
            cl: row.get(7)?,
            seq: row.get(8)?,
        })
    })?;

    rows.collect()
}

pub fn get_changes_since_excluding(
    conn: &Connection,
    version: i64,
    exclude_site_id: &[u8],
) -> Result<Vec<Changeset>, rusqlite::Error> {
    let mut stmt = conn.prepare(
        "SELECT [table], [pk], [cid], [val], [col_version], [db_version], [site_id], [cl], [seq] \
         FROM crsql_changes WHERE db_version > ? AND site_id != ?"
    )?;

    let rows = stmt.query_map(rusqlite::params![version, exclude_site_id], |row| {
        Ok(Changeset {
            table: row.get(0)?,
            pk: row.get(1)?,
            cid: row.get(2)?,
            val: value_to_crvalue(row.get::<_, Value>(3)?),
            col_version: row.get(4)?,
            db_version: row.get(5)?,
            site_id: row.get(6)?,
            cl: row.get(7)?,
            seq: row.get(8)?,
        })
    })?;

    rows.collect()
}

pub fn apply_changes(conn: &Connection, changes: &[Changeset]) -> Result<(), rusqlite::Error> {
    let mut stmt = conn.prepare(
        "INSERT INTO crsql_changes ([table], [pk], [cid], [val], [col_version], [db_version], [site_id], [cl], [seq]) \
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )?;

    for c in changes {
        stmt.execute(rusqlite::params![
            c.table,
            c.pk,
            c.cid,
            crvalue_to_value(&c.val),
            c.col_version,
            c.db_version,
            c.site_id,
            c.cl,
            c.seq,
        ])?;
    }

    Ok(())
}

pub fn finalize_crsqlite(conn: &Connection) -> Result<(), rusqlite::Error> {
    conn.execute_batch("SELECT crsql_finalize()")?;
    Ok(())
}
