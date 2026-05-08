import { create } from "zustand";
import type { Note } from "../types";
import * as db from "../lib/db";
import { addLocalWriteId } from "../lib/sync";
import { supabase } from "../lib/supabase";

interface NotesState {
  notes: Note[];
  setNotes: (notes: Note[]) => void;
  addNote: (content: string, userId: string) => void;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  togglePin: (id: string) => void;
  loadFromLocal: (userId: string) => Promise<void>;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],

  setNotes: (notes) => set({ notes }),

  addNote: (content, userId) => {
    const now = new Date().toISOString();
    const note: Note = {
      id: crypto.randomUUID(),
      user_id: userId,
      content,
      tags: [],
      pinned: false,
      created_at: now,
      updated_at: now,
      synced_at: null,
    };
    addLocalWriteId(note.id);
    set((state) => ({ notes: [note, ...state.notes] }));

    const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
    if (isTauri) db.upsertNote(note).catch(console.error);

    supabase
      .from("notes")
      .upsert(note)
      .then(({ error }) => {
        if (!error && isTauri) db.markNoteSynced(note.id).catch(console.error);
      });
  },

  updateNote: (id, updates) => {
    addLocalWriteId(id);
    set((state) => ({
      notes: state.notes.map((n) =>
        n.id === id ? { ...n, ...updates, updated_at: new Date().toISOString() } : n
      ),
    }));
    const note = get().notes.find((n) => n.id === id);
    if (!note) return;

    const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
    if (isTauri) db.upsertNote(note).catch(console.error);

    supabase
      .from("notes")
      .upsert(note)
      .then(({ error }) => {
        if (!error && isTauri) db.markNoteSynced(note.id).catch(console.error);
      });
  },

  deleteNote: (id) => {
    set((state) => ({ notes: state.notes.filter((n) => n.id !== id) }));

    const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
    if (isTauri) db.deleteNote(id).catch(console.error);

    supabase.from("notes").delete().eq("id", id).then(({ error }) => {
      if (error) console.error("Failed to delete note from Supabase:", error);
    });
  },

  togglePin: (id) => {
    const note = get().notes.find((n) => n.id === id);
    if (note) get().updateNote(id, { pinned: !note.pinned });
  },

  loadFromLocal: async (userId) => {
    const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
    if (!isTauri) return;
    try {
      const notes = await db.getNotes(userId);
      set({ notes });
    } catch (e) {
      console.error("Failed to load notes from local DB:", e);
    }
  },
}));