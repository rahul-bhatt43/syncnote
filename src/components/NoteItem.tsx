import { useState } from "react";
import { Pin, Trash2 } from "lucide-react";
import type { Note } from "../types";

interface NoteItemProps {
  note: Note;
  onUpdate: (id: string, updates: Partial<Note>) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
}

export default function NoteItem({ note, onUpdate, onDelete, onTogglePin }: NoteItemProps) {
  const [editing, setEditing] = useState(false);

  return (
    <div
      style={{
        padding: "10px 12px",
        borderBottom: "1px solid var(--border)",
        background: note.pinned ? "var(--accent-dim)" : "transparent",
        transition: "background 0.15s",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
        <div style={{ flex: 1, minHeight: 20 }}>
          {editing ? (
            <textarea
              autoFocus
              value={note.content}
              onChange={(e) => onUpdate(note.id, { content: e.target.value })}
              onBlur={() => setEditing(false)}
              style={{
                width: "100%",
                background: "var(--bg-secondary)",
                border: "1px solid var(--accent)",
                borderRadius: 4,
                color: "var(--text-primary)",
                fontSize: 13,
                padding: 6,
                resize: "vertical",
                minHeight: 40,
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          ) : (
            <div
              onClick={() => setEditing(true)}
              style={{
                color: "var(--text-primary)",
                fontSize: 13,
                lineHeight: 1.5,
                cursor: "text",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {note.content || (
                <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                  Empty note — click to edit
                </span>
              )}
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
          <button
            onClick={() => onTogglePin(note.id)}
            title={note.pinned ? "Unpin" : "Pin"}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 4,
              borderRadius: 4,
              color: note.pinned ? "var(--accent)" : "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent)")}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = note.pinned ? "var(--accent)" : "var(--text-muted)")
            }
          >
            <Pin size={13} />
          </button>
          <button
            onClick={() => onDelete(note.id)}
            title="Delete"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 4,
              borderRadius: 4,
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--danger)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-muted)")}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}