import { useState } from 'react';
import {
  ListChecks,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import type { DeliverableItem } from '../../types/brief';
import { createLocalId } from '../../utils/storage';

interface DeliverablesSectionProps {
  items: DeliverableItem[];
  searchQuery: string;
  onUpdateItems: (items: DeliverableItem[]) => void;
}

export function DeliverablesSection({
  items,
  searchQuery,
  onUpdateItems,
}: DeliverablesSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editInferred, setEditInferred] = useState(false);

  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newInferred, setNewInferred] = useState(false);

  const completedCount = items.filter((d) => d.completed).length;
  const progressPct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleItems = normalizedQuery
    ? items.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.notes.toLowerCase().includes(normalizedQuery)
      )
    : items;

  const toggleCompleted = (id: string) => {
    onUpdateItems(
      items.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const startEdit = (item: DeliverableItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditNotes(item.notes);
    setEditInferred(item.isInferred);
  };

  const saveEdit = () => {
    if (!editingId || !editTitle.trim()) return;
    onUpdateItems(
      items.map((item) =>
        item.id === editingId
          ? {
              ...item,
              title: editTitle.trim(),
              notes: editNotes.trim(),
              isInferred: editInferred,
            }
          : item
      )
    );
    setEditingId(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created: DeliverableItem = {
      id: createLocalId('del'),
      title: newTitle.trim(),
      notes: newNotes.trim(),
      completed: false,
      isInferred: newInferred,
    };
    onUpdateItems([...items, created]);
    setNewTitle('');
    setNewNotes('');
    setNewInferred(false);
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    onUpdateItems(items.filter((item) => item.id !== id));
    if (editingId === id) setEditingId(null);
  };

  return (
    <section
      id="section-deliverables"
      aria-labelledby="heading-deliverables"
      className="rounded-2xl bg-white/95 backdrop-blur-xl border border-indigo-100/90 shadow-[0_12px_36px_-18px_rgba(79,70,229,0.12)] overflow-hidden"
    >
      {/* Section Header */}
      <div className="px-5 py-4 border-b border-indigo-100/80 bg-gradient-to-r from-indigo-50/80 via-white to-cyan-50/45">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <ListChecks className="w-4 h-4 text-indigo-600 shrink-0" />
              <h2
                id="heading-deliverables"
                className="font-display text-base font-bold text-slate-900"
              >
                Deliverables Checklist
              </h2>
              <span className="font-mono text-xs font-semibold tabular-nums text-indigo-700">
                {completedCount}/{items.length} completed
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Check off tasks and outputs as you complete them. Inferred deliverables are labeled for client confirmation.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Deliverable</span>
          </button>
        </div>

        {/* Clean Progress Track */}
        {items.length > 0 && (
          <div className="mt-3.5 flex items-center gap-3">
            <div
              className="flex-1 h-2 rounded-full bg-indigo-100/80 overflow-hidden"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Deliverables completion progress"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-indigo-700 w-9 text-right">
              {progressPct}%
            </span>
          </div>
        )}
      </div>

      {/* Add Form */}
      {isAdding && (
        <form
          onSubmit={handleAdd}
          className="p-4 sm:p-5 bg-[#F8F7FF] border-b border-indigo-100/80 space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deliverable Title
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Responsive Shopify storefront theme with subscription selector"
              autoFocus
              className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Scope Notes (optional)
            </label>
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Acceptance criteria, dependencies, or review notes"
              className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={newInferred}
                onChange={(e) => setNewInferred(e.target.checked)}
                className="rounded border-indigo-300 bg-white text-violet-600 focus:ring-violet-500"
              />
              <span>Mark as inferred (needs client confirmation)</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 shadow-xs transition-all cursor-pointer"
              >
                Add Deliverable
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Checklist */}
      {visibleItems.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-slate-500">
          {items.length === 0
            ? 'No deliverables added yet. Click "Add Deliverable" to outline expected outputs.'
            : 'No deliverables match your current search filter.'}
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visibleItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <li
                key={item.id}
                className="px-5 py-3.5 hover:bg-indigo-50/30 transition-colors"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      autoFocus
                      className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                    />
                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Scope notes (optional)"
                      className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editInferred}
                          onChange={(e) => setEditInferred(e.target.checked)}
                          className="rounded border-indigo-300 bg-white text-violet-600 focus:ring-violet-500"
                        />
                        <span>Inferred — needs client confirmation</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          disabled={!editTitle.trim()}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 shadow-xs cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.completed}
                        aria-label={`Mark "${item.title}" as ${
                          item.completed ? 'incomplete' : 'completed'
                        }`}
                        onClick={() => toggleCompleted(item.id)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                          item.completed
                            ? 'bg-gradient-to-br from-violet-600 to-cyan-500 border-transparent text-white shadow-xs'
                            : 'bg-white border-slate-300 hover:border-violet-500'
                        }`}
                      >
                        {item.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className={`text-sm sm:text-[15px] font-medium leading-snug transition-colors ${
                              item.completed
                                ? 'line-through text-slate-400'
                                : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 text-xs">
                            ·
                          </span>
                          {item.isInferred ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-violet-700">
                              <Sparkles className="w-3 h-3 shrink-0" />
                              <span>Inferred — confirm with client</span>
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500">Explicitly requested</span>
                          )}
                        </div>
                        {item.notes && (
                          <p
                            className={`mt-1 text-xs leading-relaxed ${
                              item.completed ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {item.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        title="Edit deliverable"
                        aria-label="Edit deliverable"
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete deliverable"
                        aria-label="Delete deliverable"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
