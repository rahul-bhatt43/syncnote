import { Pin, Trash2, Check } from "lucide-react";
import type { Todo } from "../types";

interface TodoItemProps {
  todo: Todo;
  onToggleDone: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
}

export default function TodoItem({ todo, onToggleDone, onDelete, onTogglePin }: TodoItemProps) {
  return (
    <div
      style={{
        padding: "10px 12px",
        borderBottom: "1px solid var(--border)",
        background: todo.pinned ? "var(--accent-dim)" : "transparent",
        transition: "background 0.15s",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button
          onClick={() => onToggleDone(todo.id)}
          style={{
            width: 18,
            height: 18,
            borderRadius: 4,
            border: todo.done ? "none" : "1.5px solid var(--text-muted)",
            background: todo.done ? "var(--accent)" : "transparent",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            padding: 0,
          }}
        >
          {todo.done && <Check size={12} color="white" strokeWidth={3} />}
        </button>

        <span
          style={{
            flex: 1,
            fontSize: 13,
            color: todo.done ? "var(--text-muted)" : "var(--text-primary)",
            textDecoration: todo.done ? "line-through" : "none",
            lineHeight: 1.4,
          }}
        >
          {todo.title}
        </span>

        {todo.due_at && (
          <span
            style={{
              fontSize: 10,
              color: "var(--text-muted)",
              fontFamily: "'JetBrains Mono', monospace",
              flexShrink: 0,
            }}
          >
            {new Date(todo.due_at).toLocaleDateString()}
          </span>
        )}

        <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
          <button
            onClick={() => onTogglePin(todo.id)}
            title={todo.pinned ? "Unpin" : "Pin"}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: 4,
              borderRadius: 4,
              color: todo.pinned ? "var(--accent)" : "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent)")}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = todo.pinned ? "var(--accent)" : "var(--text-muted)")
            }
          >
            <Pin size={13} />
          </button>
          <button
            onClick={() => onDelete(todo.id)}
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