import { useState } from 'react';
import {
  HelpCircle,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Copy,
} from 'lucide-react';
import type { ClientQuestion } from '../../types/brief';
import { createLocalId } from '../../utils/storage';

interface ClientQuestionsSectionProps {
  items: ClientQuestion[];
  searchQuery: string;
  onUpdateItems: (items: ClientQuestion[]) => void;
  onCopyQuestionsEmail: () => void;
}

const TOPICS = ['Scope', 'Timeline', 'Budget', 'Design', 'Technical', 'Content', 'Ownership'];

export function ClientQuestionsSection({
  items,
  searchQuery,
  onUpdateItems,
  onCopyQuestionsEmail,
}: ClientQuestionsSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editTopic, setEditTopic] = useState('Scope');
  const [editWhy, setEditWhy] = useState('');

  const [isAdding, setIsAdding] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newTopic, setNewTopic] = useState('Scope');
  const [newWhy, setNewWhy] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleItems = normalizedQuery
    ? items.filter(
        (item) =>
          item.question.toLowerCase().includes(normalizedQuery) ||
          item.topic.toLowerCase().includes(normalizedQuery) ||
          item.whyItMatters.toLowerCase().includes(normalizedQuery)
      )
    : items;

  const startEdit = (item: ClientQuestion) => {
    setEditingId(item.id);
    setEditQuestion(item.question);
    setEditTopic(item.topic);
    setEditWhy(item.whyItMatters);
  };

  const saveEdit = () => {
    if (!editingId || !editQuestion.trim()) return;
    onUpdateItems(
      items.map((item) =>
        item.id === editingId
          ? {
              ...item,
              question: editQuestion.trim(),
              topic: editTopic.trim() || 'Scope',
              whyItMatters: editWhy.trim(),
            }
          : item
      )
    );
    setEditingId(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    const created: ClientQuestion = {
      id: createLocalId('q'),
      question: newQuestion.trim(),
      topic: newTopic.trim() || 'Scope',
      whyItMatters: newWhy.trim(),
    };
    onUpdateItems([...items, created]);
    setNewQuestion('');
    setNewTopic('Scope');
    setNewWhy('');
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    onUpdateItems(items.filter((item) => item.id !== id));
    if (editingId === id) setEditingId(null);
  };

  return (
    <section
      id="section-questions"
      aria-labelledby="heading-questions"
      className="rounded-2xl bg-white/95 backdrop-blur-xl border border-indigo-100/90 shadow-[0_12px_36px_-18px_rgba(79,70,229,0.12)] overflow-hidden"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 border-b border-violet-100/80 bg-gradient-to-r from-violet-50/85 via-white to-rose-50/40">
        <div>
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4 text-violet-600 shrink-0" />
            <h2
              id="heading-questions"
              className="font-display text-base font-bold text-slate-900"
            >
              Questions for the Client
            </h2>
            <span className="font-mono text-xs font-semibold tabular-nums text-violet-700">
              {items.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Targeted discovery questions to clarify before locking scope or starting work.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {items.length > 0 && (
            <button
              type="button"
              onClick={onCopyQuestionsEmail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white hover:bg-indigo-50/70 hover:text-indigo-700 border border-indigo-200/80 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Email Draft</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100/80 border border-violet-200/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Question</span>
          </button>
        </div>
      </div>

      {/* Add Form */}
      {isAdding && (
        <form
          onSubmit={handleAdd}
          className="p-4 sm:p-5 bg-[#FAF8FF] border-b border-violet-100/80 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Question for the Client
              </label>
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="e.g., Will your team provide finalized product copy and imagery before design begins?"
                autoFocus
                className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Topic</label>
              <select
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                className="w-full rounded-lg bg-white border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Why it matters (optional)
            </label>
            <input
              type="text"
              value={newWhy}
              onChange={(e) => setNewWhy(e.target.value)}
              placeholder="Briefly note how the answer changes timeline or pricing"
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
              disabled={!newQuestion.trim()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 shadow-xs transition-all cursor-pointer"
            >
              Save Question
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {visibleItems.length === 0 ? (
        <div className="px-5 py-8 text-center text-sm text-slate-500">
          {items.length === 0
            ? 'No client questions listed. Add any follow-up questions you want to send before kickoff.'
            : 'No client questions match your current search filter.'}
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visibleItems.map((item, idx) => {
            const isEditing = editingId === item.id;
            return (
              <li
                key={item.id}
                className="px-5 py-4 hover:bg-violet-50/30 transition-colors"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-3">
                        <label className="sr-only">Question</label>
                        <input
                          type="text"
                          value={editQuestion}
                          onChange={(e) => setEditQuestion(e.target.value)}
                          autoFocus
                          className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                        />
                      </div>
                      <div>
                        <label className="sr-only">Topic</label>
                        <input
                          type="text"
                          value={editTopic}
                          onChange={(e) => setEditTopic(e.target.value)}
                          placeholder="Topic"
                          className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="sr-only">Why it matters</label>
                      <input
                        type="text"
                        value={editWhy}
                        onChange={(e) => setEditWhy(e.target.value)}
                        placeholder="Why this matters (optional)"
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
                        disabled={!editQuestion.trim()}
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
                        <span className="font-mono font-semibold tabular-nums text-violet-600">
                          Q{String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-medium text-slate-700">{item.topic}</span>
                      </div>
                      <p className="text-sm sm:text-[15px] text-slate-900 leading-relaxed">
                        {item.question}
                      </p>
                      {item.whyItMatters && (
                        <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                          Why ask: {item.whyItMatters}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        title="Edit question"
                        aria-label="Edit question"
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete question"
                        aria-label="Delete question"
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
