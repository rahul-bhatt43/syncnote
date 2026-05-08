import { supabase } from "./supabase";
import * as db from "./db";
import type { Note, Todo } from "../types";

const localWriteIds = new Set<string>();

export function addLocalWriteId(id: string): void {
  localWriteIds.add(id);
}

export function removeLocalWriteId(id: string): void {
  localWriteIds.delete(id);
}

let notesChannel: ReturnType<typeof supabase.channel> | null = null;
let todosChannel: ReturnType<typeof supabase.channel> | null = null;

export function subscribeToNotes(
  userId: string,
  onInsert: (note: Note) => void,
  onUpdate: (note: Note) => void,
  onDelete: (id: string) => void
): void {
  notesChannel = supabase
    .channel("notes-realtime")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "notes", filter: `user_id=eq.${userId}` },
      (payload) => {
        const { eventType, new: newRow, old: oldRow } = payload;
        if (eventType === "INSERT") {
          if (localWriteIds.has(newRow.id)) {
            removeLocalWriteId(newRow.id);
            return;
          }
          onInsert(newRow as Note);
        } else if (eventType === "UPDATE") {
          if (localWriteIds.has(newRow.id)) {
            removeLocalWriteId(newRow.id);
            return;
          }
          onUpdate(newRow as Note);
        } else if (eventType === "DELETE") {
          onDelete((oldRow as Note).id);
        }
      }
    )
    .subscribe();
}

export function subscribeToTodos(
  userId: string,
  onInsert: (todo: Todo) => void,
  onUpdate: (todo: Todo) => void,
  onDelete: (id: string) => void
): void {
  todosChannel = supabase
    .channel("todos-realtime")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "todos", filter: `user_id=eq.${userId}` },
      (payload) => {
        const { eventType, new: newRow, old: oldRow } = payload;
        if (eventType === "INSERT") {
          if (localWriteIds.has(newRow.id)) {
            removeLocalWriteId(newRow.id);
            return;
          }
          onInsert(newRow as Todo);
        } else if (eventType === "UPDATE") {
          if (localWriteIds.has(newRow.id)) {
            removeLocalWriteId(newRow.id);
            return;
          }
          onUpdate(newRow as Todo);
        } else if (eventType === "DELETE") {
          onDelete((oldRow as Todo).id);
        }
      }
    )
    .subscribe();
}

export async function flushUnsynced(userId: string): Promise<void> {
  const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
  if (!isTauri) return;

  try {
    const notes = await db.getNotes(userId);
    const unsyncedNotes = notes.filter((n) => n.synced_at === null);
    for (const note of unsyncedNotes) {
      const { error } = await supabase.from("notes").upsert(note);
      if (!error) {
        await db.markNoteSynced(note.id);
      }
    }
  } catch (e) {
    console.error("Failed to flush unsynced notes:", e);
  }
}

export function unsubscribeAll(): void {
  if (notesChannel) {
    supabase.removeChannel(notesChannel);
    notesChannel = null;
  }
  if (todosChannel) {
    supabase.removeChannel(todosChannel);
    todosChannel = null;
  }
}