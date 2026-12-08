import { useState } from 'react';
import {
  AlertTriangle,
  HelpCircle,
  Sparkles,
  Plus,
  Pencil,
  Trash2,
  ArrowUpRight,
  Check,
  X,
} from 'lucide-react';
import type { UnclearDetail, UnclearDetailType } from '../../types/brief';
import { createLocalId } from '../../utils/storage';

interface UnclearDetailsSectionProps {
  items: UnclearDetail[];
  searchQuery: string;
  onUpdateItems: (items: UnclearDetail[]) => void;
  onPromoteToConfirmed: (item: UnclearDetail) => void;
}

const DETAIL_TYPES: UnclearDetailType[] = [
  'Ambiguous',
  'Missing Information',
  'Inferred — Needs Confirmation',
];

function getTypeStyle(detailType: UnclearDetailType) {
  switch (detailType) {
    case 'Inferred — Needs Confirmation':
      return {
        textClass: 'text-violet-700',
        Icon: Sparkles,
      };
    case 'Ambiguous':
      return {
        textClass: 'text-amber-700',
        Icon: HelpCircle,
      };
    case 'Missing Information':
    default:
      return {
        textClass: 'text-rose-600',
        Icon: AlertTriangle,
      };
  }
}

export function UnclearDetailsSection({
  items,
  searchQuery,
  onUpdateItems,
  onPromoteToConfirmed,
}: UnclearDetailsSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editType, setEditType] = useState<UnclearDetailType>('Missing Information');
  const [editReason, setEditReason] = useState('');

  const [isAdding, setIsAdding] = useState(false);
  const [newText, setNewText] = useState('');
  const [newType, setNewType] = useState<UnclearDetailType>('Missing Information');
  const [newReason, setNewReason] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleItems = normalizedQuery
    ? items.filter(
        (item) =>
          item.text.toLowerCase().includes(normalizedQuery) ||
          item.detailType.toLowerCase().includes(normalizedQuery) ||
          item.reason.toLowerCase().includes(normalizedQuery)
      )
    : items;

  const startEdit = (item: UnclearDetail) => {
    setEditingId(item.id);
    setEditText(item.text);
    setEditType(item.detailType);
    setEditReason(item.reason);
  };

  const saveEdit = () => {
    if (!editingId || !editText.trim()) return;
    onUpdateItems(
      items.map((item) =>
        item.id === editingId
          ? {
              ...item,
              text: editText.trim(),
              detailType: editType,
              reason: editReason.trim(),
            }
          : item
      )
    );
    setEditingId(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const created: UnclearDetail = {
      id: createLocalId('gap'),
      text: newText.trim(),
      detailType: newType,
      reason: newReason.trim() || 'Requires clarification from the client before starting work.',
    };
    onUpdateItems([...items, created]);
    setNewText('');
    setNewType('Missing Information');
    setNewReason('');
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    onUpdateItems(items.filter((item) => item.id !== id));
    if (editingId === id) setEditingId(null);
  };

  return (
    <section
      id="section-unclear"
      aria-labelledby="heading-unclear"
      className="rounded-2xl bg-white/95 backdrop-blur-xl border border-indigo-100/90 shadow-[0_12px_36px_-18px_rgba(79,70,229,0.12)] overflow-hidden"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 border-b border-amber-100/90 bg-gradient-to-r from-amber-50/75 via-rose-50/40 to-white">
        <div>
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <h2
              id="heading-unclear"
              className="font-display text-base font-bold text-slate-900"
            >
              Unclear or Missing Details
            </h2>
            <span className="font-mono text-xs font-semibold tabular-nums text-amber-700">
              {items.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Ambiguities, omitted constraints, and inferred assumptions labeled for client sign-off.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Open Detail</span>
        </button>
      </div>

      {/* Add Form */}
      {isAdding && (
        <form
          onSubmit={handleAdd}
          className="p-4 sm:p-5 bg-[#FFFBF5] border-b border-amber-100/80 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unclear or Missing Item
              </label>
              <input
                type="text"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="e.g., Exact launch date and whether copywriting is included"
                autoFocus
                className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Classification
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as UnclearDetailType)}
                className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
              >
                {DETAIL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Why clarification is needed
            </label>
            <input
              type="text"
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
              placeholder="Explain how this impacts estimate, scope, or timeline"
              className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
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
              Save Detail
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {visibleItems.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-slate-500">
          {items.length === 0
            ? 'All ambiguities and missing details have been resolved.'
            : 'No unclear details match your current search filter.'}
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visibleItems.map((item, idx) => {
            const isEditing = editingId === item.id;
            const { textClass, Icon } = getTypeStyle(item.detailType);

            return (
              <li
                key={item.id}
                className="px-5 py-4 hover:bg-amber-50/25 transition-colors"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="sr-only">Detail text</label>
                        <input
                          type="text"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          autoFocus
                          className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                        />
                      </div>
                      <div>
                        <label className="sr-only">Classification</label>
                        <select
                          value={editType}
                          onChange={(e) => setEditType(e.target.value as UnclearDetailType)}
                          className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                        >
                          {DETAIL_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="sr-only">Reason</label>
                      <input
                        type="text"
                        value={editReason}
                        onChange={(e) => setEditReason(e.target.value)}
                        placeholder="Why clarification is needed"
                        className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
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
                      <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                        <span className="font-mono font-semibold tabular-nums text-slate-400">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className={`inline-flex items-center gap-1 font-semibold ${textClass}`}>
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{item.detailType}</span>
                        </span>
                      </div>
                      <p className="text-sm sm:text-[15px] text-slate-900 leading-relaxed">
                        {item.text}
                      </p>
                      {item.reason && (
                        <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                          {item.reason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPromoteToConfirmed(item)}
                        title="Promote to Confirmed Requirements"
                        aria-label="Promote to Confirmed Requirements"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-cyan-700 hover:bg-cyan-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Confirm</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        title="Edit detail"
                        aria-label="Edit detail"
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete detail"
                        aria-label="Delete detail"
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
