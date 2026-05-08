import { create } from "zustand";
import type { Todo } from "../types";
import * as db from "../lib/db";
import { addLocalWriteId } from "../lib/sync";
import { supabase } from "../lib/supabase";

interface TodosState {
  todos: Todo[];
  setTodos: (todos: Todo[]) => void;
  addTodo: (title: string, userId: string) => void;
  updateTodo: (id: string, updates: Partial<Todo>) => void;
  toggleDone: (id: string) => void;
  deleteTodo: (id: string) => void;
  togglePin: (id: string) => void;
  incompleteTodosCount: () => number;
  loadFromLocal: (userId: string) => Promise<void>;
}

export const useTodosStore = create<TodosState>((set, get) => ({
  todos: [],

  setTodos: (todos) => set({ todos }),

  addTodo: (title, userId) => {
    const now = new Date().toISOString();
    const todo: Todo = {
      id: crypto.randomUUID(),
      user_id: userId,
      title,
      done: false,
      pinned: false,
      due_at: null,
      created_at: now,
      updated_at: now,
    };
    addLocalWriteId(todo.id);
    set((state) => ({ todos: [todo, ...state.todos] }));

    const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
    if (isTauri) db.upsertTodo(todo).catch(console.error);

    supabase
      .from("todos")
      .upsert(todo)
      .then(({ error }) => {
        if (error) console.error("Failed to sync todo:", error);
      });
  },

  updateTodo: (id, updates) => {
    addLocalWriteId(id);
    set((state) => ({
      todos: state.todos.map((t) =>
        t.id === id ? { ...t, ...updates, updated_at: new Date().toISOString() } : t
      ),
    }));
    const todo = get().todos.find((t) => t.id === id);
    if (!todo) return;

    const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
    if (isTauri) db.upsertTodo(todo).catch(console.error);

    supabase
      .from("todos")
      .upsert(todo)
      .then(({ error }) => {
        if (error) console.error("Failed to sync todo update:", error);
      });
  },

  toggleDone: (id) => {
    const todo = get().todos.find((t) => t.id === id);
    if (todo) get().updateTodo(id, { done: !todo.done });
  },

  deleteTodo: (id) => {
    set((state) => ({ todos: state.todos.filter((t) => t.id !== id) }));

    const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
    if (isTauri) db.deleteTodo(id).catch(console.error);

    supabase.from("todos").delete().eq("id", id).then(({ error }) => {
      if (error) console.error("Failed to delete todo from Supabase:", error);
    });
  },

  togglePin: (id) => {
    const todo = get().todos.find((t) => t.id === id);
    if (todo) get().updateTodo(id, { pinned: !todo.pinned });
  },

  incompleteTodosCount: () => {
    return get().todos.filter((t) => !t.done).length;
  },

  loadFromLocal: async (userId) => {
    const isTauri = typeof window !== "undefined" && "__TAURI__" in window;
    if (!isTauri) return;
    try {
      const todos = await db.getTodos(userId);
      set({ todos });
    } catch (e) {
      console.error("Failed to load todos from local DB:", e);
    }
  },
}));