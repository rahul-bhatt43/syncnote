export type Tab = "notes" | "todos";

export interface Note {
  id: string;
  user_id: string;
  content: string;
  tags: string[];
  pinned: boolean;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export interface Todo {
  id: string;
  user_id: string;
  title: string;
  done: boolean;
  pinned: boolean;
  due_at: string | null;
  created_at: string;
  updated_at: string;
}