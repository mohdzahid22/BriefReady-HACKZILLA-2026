import { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
  ArrowDownRight,
  Check,
  X,
} from 'lucide-react';
import type { ConfirmedRequirement } from '../../types/brief';
import { createLocalId } from '../../utils/storage';

interface ConfirmedRequirementsSectionProps {
  items: ConfirmedRequirement[];
  searchQuery: string;
  onUpdateItems: (items: ConfirmedRequirement[]) => void;
  onMoveToUnclear: (item: ConfirmedRequirement) => void;
}

const CATEGORY_SUGGESTIONS = ['Scope', 'Design', 'Technical', 'Content', 'Timeline', 'Business Goal'];

export function ConfirmedRequirementsSection({
  items,
  searchQuery,
  onUpdateItems,
  onMoveToUnclear,
}: ConfirmedRequirementsSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editCategory, setEditCategory] = useState('Scope');
  const [editQuote, setEditQuote] = useState('');

  const [isAdding, setIsAdding] = useState(false);
  const [newText, setNewText] = useState('');
  const [newCategory, setNewCategory] = useState('Scope');
  const [newQuote, setNewQuote] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleItems = normalizedQuery
    ? items.filter(
        (item) =>
          item.text.toLowerCase().includes(normalizedQuery) ||
          item.category.toLowerCase().includes(normalizedQuery) ||
          (item.sourceQuote ?? '').toLowerCase().includes(normalizedQuery)
      )
    : items;

  const startEdit = (item: ConfirmedRequirement) => {
    setEditingId(item.id);
    setEditText(item.text);
    setEditCategory(item.category);
    setEditQuote(item.sourceQuote ?? '');
  };

  const saveEdit = () => {
    if (!editingId || !editText.trim()) return;
    onUpdateItems(
      items.map((item) =>
        item.id === editingId
          ? {
              ...item,
              text: editText.trim(),
              category: editCategory.trim() || 'Scope',
              sourceQuote: editQuote.trim(),
            }
          : item
      )
    );
    setEditingId(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const created: ConfirmedRequirement = {
      id: createLocalId('req'),
      text: newText.trim(),
      category: newCategory.trim() || 'Scope',
      sourceQuote: newQuote.trim(),
    };
    onUpdateItems([...items, created]);
    setNewText('');
    setNewCategory('Scope');
    setNewQuote('');
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    onUpdateItems(items.filter((item) => item.id !== id));
    if (editingId === id) setEditingId(null);
  };

  return (
    <section
      id="section-confirmed"
      aria-labelledby="heading-confirmed"
      className="rounded-2xl bg-white/95 backdrop-blur-xl border border-indigo-100/90 shadow-[0_12px_36px_-18px_rgba(79,70,229,0.12)] overflow-hidden"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 border-b border-cyan-100/80 bg-gradient-to-r from-cyan-50/80 via-white to-white">
        <div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-cyan-600 shrink-0" />
            <h2
              id="heading-confirmed"
              className="font-display text-base font-bold text-slate-900"
            >
              Confirmed Requirements
            </h2>
            <span className="font-mono text-xs font-semibold tabular-nums text-cyan-700">
              {items.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Explicitly stated in the original client request — never assumptions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100/80 border border-cyan-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Requirement</span>
        </button>
      </div>

      {/* Add Form */}
      {isAdding && (
        <form
          onSubmit={handleAdd}
          className="p-4 sm:p-5 bg-[#F7FDFF] border-b border-cyan-100/80 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirmed Requirement
              </label>
              <input
                type="text"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="e.g., Customers can choose grind type and delivery frequency"
                autoFocus
                className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
              >
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Source Reference (optional)
            </label>
            <input
              type="text"
              value={newQuote}
              onChange={(e) => setNewQuote(e.target.value)}
              placeholder="Short phrase from the client message or email date"
              className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!newText.trim()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 shadow-xs transition-all cursor-pointer"
            >
              Save Requirement
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {visibleItems.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-slate-500">
          {items.length === 0
            ? 'No explicitly confirmed requirements were extracted. Add confirmed details once the client clarifies them.'
            : 'No confirmed requirements match your current search filter.'}
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visibleItems.map((item, idx) => {
            const isEditing = editingId === item.id;
            return (
              <li
                key={item.id}
                className="px-5 py-4 hover:bg-cyan-50/30 transition-colors"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-3">
                        <label className="sr-only">Requirement text</label>
                        <input
                          type="text"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          autoFocus
                          className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
                        />
                      </div>
                      <div>
                        <label className="sr-only">Category</label>
                        <input
                          type="text"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          placeholder="Category"
                          className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="sr-only">Source quote</label>
                      <input
                        type="text"
                        value={editQuote}
                        onChange={(e) => setEditQuote(e.target.value)}
                        placeholder="Source quote from client message (optional)"
                        className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/15"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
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
                        disabled={!editText.trim()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 shadow-xs cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                        <span className="font-mono font-semibold tabular-nums text-cyan-700">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-medium text-slate-700">{item.category}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-medium text-cyan-700">Confirmed</span>
                      </div>
                      <p className="text-sm sm:text-[15px] text-slate-900 leading-relaxed">
                        {item.text}
                      </p>
                      {item.sourceQuote && (
                        <p className="mt-1.5 text-xs text-slate-500 italic">
                          Source: “{item.sourceQuote}”
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        title="Edit requirement"
                        aria-label="Edit requirement"
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveToUnclear(item)}
                        title="Move to Unclear or Missing Details"
                        aria-label="Move to Unclear or Missing Details"
                        className="p-2 rounded-lg text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                      >
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete requirement"
                        aria-label="Delete requirement"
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
