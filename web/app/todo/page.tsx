"use client";

import { useCallback, useEffect, useState, type DragEvent, type FormEvent, type KeyboardEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { Gate } from "@/components/Gate";
import { RlsCheck } from "@/components/RlsCheck";
import { supabase } from "@/lib/supabase";

type Todo = { id: string; text: string; done: boolean; position: number };
const FILTERS = ["all", "active", "done"] as const;
type Filter = (typeof FILTERS)[number];
const NAME: Record<Filter, string> = { all: "All", active: "Active", done: "Done" };
const byPosition = (a: Todo, b: Todo) => a.position - b.position;

function TodoList({ user }: { user: User }) {
  const [todos, setTodos] = useState<Todo[] | null>(null);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    // No user filter: row-level security scopes this to the signed-in user.
    const { data, error } = await supabase.from("todos").select("id,text,done,position").order("position").order("created_at");
    if (error) { setErr(`Couldn't load your tasks: ${error.message}`); return; }
    setTodos(data as Todo[]);
  }, []);

  useEffect(() => { document.title = "To-do list"; load(); }, [load]);
  // Pick up changes made on another device when this tab comes back into view.
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [load]);

  // Show a change right away, then reload the saved list if the database refused it.
  async function change(next: Todo[], write: PromiseLike<{ error: { message: string } | null }>) {
    setErr(""); setTodos([...next].sort(byPosition));
    const { error } = await write;
    if (error) { await load(); setErr(`That change wasn't saved: ${error.message}`); }
  }

  if (!todos) return <p className="empty">{err || "Loading…"}</p>;

  const list = todos;
  const doneCount = list.filter((t) => t.done).length;
  const shown = list.filter((t) => filter === "all" || t.done === (filter === "done"));

  async function add(ev: FormEvent) {
    ev.preventDefault();
    const clean = text.trim();
    if (!clean || adding) return;
    setErr(""); setAdding(true);
    // user_id is not sent: the column defaults to auth.uid() and the insert policy checks it.
    const position = list.length ? list[0].position - 1 : 0;
    const { data, error } = await supabase.from("todos").insert({ text: clean, position }).select("id,text,done,position").single();
    setAdding(false);
    if (error) { setErr(`That task wasn't saved: ${error.message}`); return; }
    setTodos((now) => [data as Todo, ...(now ?? [])].sort(byPosition)); setText("");
  }

  const patch = (id: string, fields: Partial<Todo>) =>
    change(list.map((t) => (t.id === id ? { ...t, ...fields } : t)), supabase.from("todos").update(fields).eq("id", id));
  const remove = (id: string) => change(list.filter((t) => t.id !== id), supabase.from("todos").delete().eq("id", id));
  const clearDone = () => change(list.filter((t) => !t.done), supabase.from("todos").delete().in("id", list.filter((t) => t.done).map((t) => t.id)));

  function finishEdit() {
    if (!editing) return;
    const clean = editing.text.trim(), before = list.find((t) => t.id === editing.id);
    setEditing(null);
    if (clean && before && clean !== before.text) patch(editing.id, { text: clean });
  }

  // Put a task where another one is, by giving it a position between that task and its neighbour.
  function moveTo(id: string, targetId: string) {
    const from = shown.findIndex((t) => t.id === id), to = shown.findIndex((t) => t.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const target = list.findIndex((t) => t.id === targetId), down = to > from;
    const beyond = list[target + (down ? 1 : -1)];
    const position = beyond ? (list[target].position + beyond.position) / 2 : list[target].position + (down ? 1 : -1);
    patch(id, { position });
  }

  function onKey(ev: KeyboardEvent, i: number) {
    if (!ev.altKey || (ev.key !== "ArrowUp" && ev.key !== "ArrowDown")) return;
    ev.preventDefault();
    const other = shown[i + (ev.key === "ArrowUp" ? -1 : 1)];
    if (other) moveTo(shown[i].id, other.id);
  }

  return (
    <>
      <h1>To-do list</h1>
      <p className="lede">Tasks saved to Supabase, so the same list shows up on every device you sign in on.</p>

      <form className="todo-add" onSubmit={add}>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="What needs doing?" aria-label="Add a task" maxLength={200} required />
        <button className="btn btn-primary" type="submit" disabled={adding}>{adding ? "Adding…" : "Add"}</button>
      </form>
      <div className="err" role="alert">{err}</div>

      <div className="filters">
        {FILTERS.map((f) => <button className="chip" type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{NAME[f]}</button>)}
        <span className="mono todo-count" aria-live="polite">{list.length - doneCount} left{doneCount ? ` · ${doneCount} done` : ""}</span>
        {doneCount > 0 && <button className="del" type="button" onClick={clearDone}>Clear done</button>}
      </div>

      <div className="rows">
        {shown.length ? shown.map((t, i) => (
          <div className={`todo-row${dragId === t.id ? " dragging" : ""}`} key={t.id} draggable={editing?.id !== t.id}
            onDragStart={(e: DragEvent) => { setDragId(t.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.id); }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); if (dragId) moveTo(dragId, t.id); setDragId(null); }}
            onDragEnd={() => setDragId(null)} onKeyDown={(e) => onKey(e, i)}>
            <input type="checkbox" checked={t.done} onChange={() => patch(t.id, { done: !t.done })} aria-label={`Mark "${t.text}" as ${t.done ? "not done" : "done"}`} />
            {editing?.id === t.id ? (
              <input className="todo-edit" type="text" autoFocus value={editing.text} maxLength={200} aria-label="Edit task"
                onChange={(e) => setEditing({ id: t.id, text: e.target.value })} onBlur={finishEdit}
                onKeyDown={(e) => { if (e.key === "Enter") finishEdit(); else if (e.key === "Escape") setEditing(null); }} />
            ) : <span className={`todo-text${t.done ? " done" : ""}`} onDoubleClick={() => setEditing({ id: t.id, text: t.text })}>{t.text}</span>}
            <span className="todo-actions">
              <button className="del" type="button" onClick={() => setEditing({ id: t.id, text: t.text })} aria-label={`Edit "${t.text}"`}>Edit</button>
              <button className="del" type="button" onClick={() => remove(t.id)} aria-label={`Delete "${t.text}"`}>Delete</button>
            </span>
          </div>
        )) : <p className="empty">{!list.length ? "Nothing here yet. Add your first task above." : filter === "active" ? "No active tasks." : "Nothing done yet."}</p>}
      </div>
      {list.length > 1 && <p className="mono">Drag a task to reorder it, or press Alt + ↑ / ↓ while it is focused.</p>}

      <RlsCheck table="todos" userId={user.id} spoofRow={{ text: "RLS probe" }} />
      <footer className="mono">Signed in as {user.email}. Each login sees only its own tasks.</footer>
    </>
  );
}

export default function TodoPage() {
  return <Gate need="todo">{(user) => <TodoList user={user} key={user.id} />}</Gate>;
}
