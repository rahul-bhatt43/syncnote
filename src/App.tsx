import { useState, useEffect } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import AuthWindow from "./windows/AuthWindow";
import MainPanel from "./windows/MainPanel";
import { useNotesStore } from "./store/notesStore";
import { useTodosStore } from "./store/todosStore";
import {
  subscribeToNotes,
  subscribeToTodos,
  flushUnsynced,
  unsubscribeAll,
} from "./lib/sync";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Listen for Tauri "signout" event from the tray menu
  useEffect(() => {
    if (typeof window !== "undefined" && "__TAURI__" in window) {
      import("@tauri-apps/api/event").then(({ listen }) => {
        const unlisten = listen("signout", () => {
          supabase.auth.signOut();
        });
        return () => {
          unlisten.then((fn) => fn());
        };
      });
    }
  }, []);

  // Subscribe to Realtime and load local data when session changes
  useEffect(() => {
    if (!session) {
      unsubscribeAll();
      return;
    }

    const userId = session.user.id;

    // Load local SQLite data first (instant)
    useNotesStore.getState().loadFromLocal(userId);
    useTodosStore.getState().loadFromLocal(userId);

    // Set up Realtime subscriptions
    subscribeToNotes(
      userId,
      (note) => useNotesStore.getState().setNotes([...useNotesStore.getState().notes, note]),
      (note) =>
        useNotesStore.getState().setNotes(
          useNotesStore.getState().notes.map((n) => (n.id === note.id ? note : n))
        ),
      (id) =>
        useNotesStore.getState().setNotes(
          useNotesStore.getState().notes.filter((n) => n.id !== id)
        )
    );

    subscribeToTodos(
      userId,
      (todo) => useTodosStore.getState().setTodos([...useTodosStore.getState().todos, todo]),
      (todo) =>
        useTodosStore.getState().setTodos(
          useTodosStore.getState().todos.map((t) => (t.id === todo.id ? todo : t))
        ),
      (id) =>
        useTodosStore.getState().setTodos(
          useTodosStore.getState().todos.filter((t) => t.id !== id)
        )
    );

    // Flush any unsynced local data
    flushUnsynced(userId);

    return () => unsubscribeAll();
  }, [session]);

  // Also fetch initial data from Supabase (for browser mode or first load)
  useEffect(() => {
    if (!session) return;

    const userId = session.user.id;

    supabase
      .from("notes")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .then(({ data }) => {
        if (data) useNotesStore.getState().setNotes(data as any[]);
      });

    supabase
      .from("todos")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (data) useTodosStore.getState().setTodos(data as any[]);
      });
  }, [session]);

  if (!session) {
    return <AuthWindow />;
  }

  return <MainPanel session={session} />;
}