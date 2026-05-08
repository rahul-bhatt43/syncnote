import { useState } from "react";
import { X, FileText, CheckSquare, RefreshCw, LogOut } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useNotesStore } from "../store/notesStore";
import { useTodosStore } from "../store/todosStore";
import NoteItem from "../components/NoteItem";
import TodoItem from "../components/TodoItem";
import QuickAdd from "../components/QuickAdd";
import SearchBar from "../components/SearchBar";
import type { Session } from "@supabase/supabase-js";
import type { Tab } from "../types";

interface Props {
  session: Session;
}

const EMPTY_NOTES = (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "40px 20px",
      gap: 10,
    }}
  >
    <FileText size={32} color="var(--text-muted)" strokeWidth={1.5} />
    <p style={{ color: "var(--text-muted)", fontSize: 13, textAlign: "center" }}>
      No notes yet.<br />Add one above ↑
    </p>
  </div>
);

const EMPTY_TODOS = (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "40px 20px",
      gap: 10,
    }}
  >
    <CheckSquare size={32} color="var(--text-muted)" strokeWidth={1.5} />
    <p style={{ color: "var(--text-muted)", fontSize: 13, textAlign: "center" }}>
      All clear!<br />Add a todo above ↑
    </p>
  </div>
);

export default function MainPanel({ session }: Props) {
  const [tab, setTab] = useState<Tab>("notes");
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);

  const { notes, addNote, updateNote, deleteNote, togglePin: toggleNotePin } = useNotesStore();
  const { todos, addTodo, toggleDone, deleteTodo, togglePin: toggleTodoPin, incompleteTodosCount } = useTodosStore();

  const userId = session.user.id;

  const filteredNotes = search
    ? notes.filter((n) => n.content.toLowerCase().includes(search.toLowerCase()))
    : notes;

  const filteredTodos = search
    ? todos.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()))
    : todos;

  const incompleteCount = incompleteTodosCount();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const handleSync = async () => {
    setSyncing(true);
    // Brief visual feedback; actual sync is continuous via Realtime
    setTimeout(() => setSyncing(false), 800);
  };

  const handleClose = () => {
    // In Tauri this hides the window; in browser just reloads
    if (typeof window.__TAURI__ !== "undefined") {
      import("../lib/db").then(({ hideMainWindow }) => hideMainWindow());
    }
  };

  return (
    <div className="panel-root" style={{ animation: "popIn 0.2s cubic-bezier(0.34,1.56,0.64,1)" }}>
      {/* Top bar — draggable */}
      <div
        data-tauri-drag-region
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 14px 10px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 8,
              background: "var(--accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <FileText size={13} color="white" />
          </div>
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "var(--text-primary)",
              letterSpacing: "-0.2px",
            }}
          >
            SyncNote
          </span>
          {incompleteCount > 0 && (
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                background: "var(--accent)",
                color: "white",
                borderRadius: 20,
                padding: "1px 6px",
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {incompleteCount}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 4 }}>
          <button
            onClick={handleSync}
            title="Sync"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "4px",
              borderRadius: 6,
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
          >
            <RefreshCw
              size={13}
              style={{
                transition: "transform 0.5s",
                transform: syncing ? "rotate(360deg)" : "none",
              }}
            />
          </button>
          <button
            onClick={handleSignOut}
            title="Sign out"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "4px",
              borderRadius: 6,
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text-primary)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
          >
            <LogOut size={13} />
          </button>
          <button
            onClick={handleClose}
            title="Close"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "4px",
              borderRadius: 6,
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--text-primary)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Tab bar */}
      <div
        style={{
          display: "flex",
          padding: "0 12px",
          gap: 4,
          marginBottom: 10,
          flexShrink: 0,
        }}
      >
        {(["notes", "todos"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setSearch(""); }}
            style={{
              flex: 1,
              padding: "7px 0",
              borderRadius: 8,
              border: "none",
              background: tab === t ? "var(--accent-dim)" : "transparent",
              color: tab === t ? "var(--accent)" : "var(--text-muted)",
              fontSize: 13,
              fontWeight: tab === t ? 600 : 400,
              cursor: "pointer",
              fontFamily: "inherit",
              transition: "all 0.15s",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
            }}
          >
            {t === "notes" ? (
              <>
                <FileText size={13} />
                Notes
                {filteredNotes.length > 0 && (
                  <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "'JetBrains Mono', monospace" }}>
                    {notes.length}
                  </span>
                )}
              </>
            ) : (
              <>
                <CheckSquare size={13} />
                Todos
                {incompleteCount > 0 && (
                  <span style={{ fontSize: 10, color: tab === "todos" ? "var(--accent)" : "var(--text-muted)", fontFamily: "'JetBrains Mono', monospace" }}>
                    {incompleteCount}
                  </span>
                )}
              </>
            )}
          </button>
        ))}
      </div>

      {/* Quick add */}
      <QuickAdd
        placeholder={tab === "notes" ? "Add a note…" : "Add a todo…"}
        onAdd={(val) => {
          if (tab === "notes") addNote(val, userId);
          else addTodo(val, userId);
        }}
      />

      {/* Search */}
      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder={`Search ${tab}…`}
      />

      {/* List */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "0 4px 8px",
        }}
      >
        {tab === "notes" ? (
          filteredNotes.length === 0 ? (
            search ? (
              <p style={{ color: "var(--text-muted)", fontSize: 13, textAlign: "center", padding: "32px 20px" }}>
                No notes match "{search}"
              </p>
            ) : EMPTY_NOTES
          ) : (
            filteredNotes.map((note) => (
              <NoteItem
                key={note.id}
                note={note}
                onUpdate={updateNote}
                onDelete={deleteNote}
                onTogglePin={toggleNotePin}
              />
            ))
          )
        ) : filteredTodos.length === 0 ? (
          search ? (
            <p style={{ color: "var(--text-muted)", fontSize: 13, textAlign: "center", padding: "32px 20px" }}>
              No todos match "{search}"
            </p>
          ) : EMPTY_TODOS
        ) : (
          filteredTodos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggleDone={toggleDone}
              onDelete={deleteTodo}
              onTogglePin={toggleTodoPin}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: "6px 14px 10px",
          borderTop: "1px solid var(--border)",
          flexShrink: 0,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "'JetBrains Mono', monospace" }}>
          {session.user.email?.split("@")[0]}
        </span>
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#28a745",
            boxShadow: "0 0 0 2px rgba(40,167,69,0.2)",
          }}
          title="Synced"
        />
      </div>
    </div>
  );
}
