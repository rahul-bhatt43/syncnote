use rusqlite::{params, Connection, Result as SqlResult};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

pub type DbConn = Connection;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Note {
    pub id: String,
    pub user_id: String,
    pub content: String,
    pub tags: String, // JSON-encoded Vec<String>
    pub pinned: bool,
    pub created_at: String,
    pub updated_at: String,
    pub synced_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Todo {
    pub id: String,
    pub user_id: String,
    pub title: String,
    pub done: bool,
    pub pinned: bool,
    pub due_at: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

fn db_path() -> PathBuf {
    let mut path = dirs::data_dir().expect("Could not find data directory");
    path.push("syncnote");
    std::fs::create_dir_all(&path).ok();
    path.push("syncnote.db");
    path
}

pub fn init_db() -> SqlResult<Connection> {
    let path = db_path();
    let conn = Connection::open(&path)?;

    conn.execute_batch(
        "PRAGMA journal_mode = WAL;
         PRAGMA foreign_keys = ON;",
    )?;

    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS notes (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            content TEXT NOT NULL DEFAULT '',
            tags TEXT NOT NULL DEFAULT '[]',
            pinned INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS todos (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            title TEXT NOT NULL DEFAULT '',
            done INTEGER NOT NULL DEFAULT 0,
            pinned INTEGER NOT NULL DEFAULT 0,
            due_at TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_notes_user_updated ON notes(user_id, updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_todos_user_created ON todos(user_id, created_at ASC);",
    )?;

    Ok(conn)
}

pub fn get_notes(conn: &Connection, user_id: &str) -> SqlResult<Vec<Note>> {
    let mut stmt = conn.prepare(
        "SELECT id, user_id, content, tags, pinned, created_at, updated_at, synced_at FROM notes WHERE user_id = ?1 ORDER BY pinned DESC, updated_at DESC"
    )?;
    let notes = stmt
        .query_map(params![user_id], |row| {
            Ok(Note {
                id: row.get(0)?,
                user_id: row.get(1)?,
                content: row.get(2)?,
                tags: row.get(3)?,
                pinned: row.get::<_, i32>(4)? != 0,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
                synced_at: row.get(7)?,
            })
        })?
        .collect::<SqlResult<Vec<_>>>()?;
    Ok(notes)
}

pub fn upsert_note(conn: &Connection, note: &Note) -> SqlResult<Note> {
    let pinned = if note.pinned { 1 } else { 0 };
    conn.execute(
        "INSERT INTO notes (id, user_id, content, tags, pinned, created_at, updated_at, synced_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
         ON CONFLICT(id) DO UPDATE SET
            content = excluded.content,
            tags = excluded.tags,
            pinned = excluded.pinned,
            updated_at = excluded.updated_at,
            synced_at = excluded.synced_at",
        params![
            note.id,
            note.user_id,
            note.content,
            note.tags,
            pinned,
            note.created_at,
            note.updated_at,
            note.synced_at,
        ],
    )?;
    Ok(note.clone())
}

pub fn delete_note(conn: &Connection, id: &str) -> SqlResult<()> {
    conn.execute("DELETE FROM notes WHERE id = ?1", params![id])?;
    Ok(())
}

pub fn mark_note_synced(conn: &Connection, id: &str) -> SqlResult<()> {
    let now = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "UPDATE notes SET synced_at = ?1 WHERE id = ?2",
        params![now, id],
    )?;
    Ok(())
}

pub fn get_todos(conn: &Connection, user_id: &str) -> SqlResult<Vec<Todo>> {
    let mut stmt = conn.prepare(
        "SELECT id, user_id, title, done, pinned, due_at, created_at, updated_at FROM todos WHERE user_id = ?1 ORDER BY pinned DESC, created_at ASC"
    )?;
    let todos = stmt
        .query_map(params![user_id], |row| {
            Ok(Todo {
                id: row.get(0)?,
                user_id: row.get(1)?,
                title: row.get(2)?,
                done: row.get::<_, i32>(3)? != 0,
                pinned: row.get::<_, i32>(4)? != 0,
                due_at: row.get(5)?,
                created_at: row.get(6)?,
                updated_at: row.get(7)?,
            })
        })?
        .collect::<SqlResult<Vec<_>>>()?;
    Ok(todos)
}

pub fn upsert_todo(conn: &Connection, todo: &Todo) -> SqlResult<Todo> {
    let done = if todo.done { 1 } else { 0 };
    let pinned = if todo.pinned { 1 } else { 0 };
    conn.execute(
        "INSERT INTO todos (id, user_id, title, done, pinned, due_at, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
         ON CONFLICT(id) DO UPDATE SET
            title = excluded.title,
            done = excluded.done,
            pinned = excluded.pinned,
            due_at = excluded.due_at,
            updated_at = excluded.updated_at",
        params![
            todo.id,
            todo.user_id,
            todo.title,
            done,
            pinned,
            todo.due_at,
            todo.created_at,
            todo.updated_at,
        ],
    )?;
    Ok(todo.clone())
}

pub fn delete_todo(conn: &Connection, id: &str) -> SqlResult<()> {
    conn.execute("DELETE FROM todos WHERE id = ?1", params![id])?;
    Ok(())
}