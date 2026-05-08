use std::sync::Mutex;
use tauri::State;

use crate::db;

pub type DbState = Mutex<rusqlite::Connection>;

#[tauri::command]
pub fn get_notes(state: State<'_, DbState>, user_id: String) -> Result<Vec<db::Note>, String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    db::get_notes(&conn, &user_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn upsert_note(state: State<'_, DbState>, note: db::Note) -> Result<db::Note, String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    db::upsert_note(&conn, &note).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_note(state: State<'_, DbState>, id: String) -> Result<(), String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    db::delete_note(&conn, &id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_todos(state: State<'_, DbState>, user_id: String) -> Result<Vec<db::Todo>, String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    db::get_todos(&conn, &user_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn upsert_todo(state: State<'_, DbState>, todo: db::Todo) -> Result<db::Todo, String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    db::upsert_todo(&conn, &todo).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_todo(state: State<'_, DbState>, id: String) -> Result<(), String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    db::delete_todo(&conn, &id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn mark_note_synced(state: State<'_, DbState>, id: String) -> Result<(), String> {
    let conn = state.lock().map_err(|e| e.to_string())?;
    db::mark_note_synced(&conn, &id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn hide_main_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("main") {
        win.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn show_main_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("main") {
        win.show().map_err(|e| e.to_string())?;
        win.set_focus().map_err(|e| e.to_string())?;
    }
    Ok(())
}