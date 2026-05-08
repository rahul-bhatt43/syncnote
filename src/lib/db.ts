import { invoke } from "@tauri-apps/api/core";
import type { Note, Todo } from "../types";

export async function getNotes(userId: string): Promise<Note[]> {
  return invoke<Note[]>("get_notes", { userId });
}

export async function upsertNote(note: Note): Promise<Note> {
  return invoke<Note>("upsert_note", { note });
}

export async function deleteNote(id: string): Promise<void> {
  return invoke("delete_note", { id });
}

export async function getTodos(userId: string): Promise<Todo[]> {
  return invoke<Todo[]>("get_todos", { userId });
}

export async function upsertTodo(todo: Todo): Promise<Todo> {
  return invoke<Todo>("upsert_todo", { todo });
}

export async function deleteTodo(id: string): Promise<void> {
  return invoke("delete_todo", { id });
}

export async function markNoteSynced(id: string): Promise<void> {
  return invoke("mark_note_synced", { id });
}

export async function hideMainWindow(): Promise<void> {
  return invoke("hide_main_window");
}

export async function showMainWindow(): Promise<void> {
  return invoke("show_main_window");
}