import { useEffect, useState } from 'react';
import { Loader2, Check } from 'lucide-react';

const STAGES = [
  'Reading original client request',
  'Separating confirmed requirements from ambiguities',
  'Identifying deliverables and missing constraints',
  'Drafting discovery questions for the client',
];

interface LoadingBriefStateProps {
  statusMessage?: string | null;
  onCancel?: () => void;
}

export function LoadingBriefState({ statusMessage, onCancel }: LoadingBriefStateProps) {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="rounded-2xl bg-white/95 backdrop-blur-xl border border-indigo-100 shadow-[0_24px_60px_-24px_rgba(79,70,229,0.16)] overflow-hidden">
        {/* Vibrant top gradient accent bar */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-violet-600 via-cyan-400 to-rose-400"
        />

        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-50 to-cyan-50 border border-indigo-100 flex items-center justify-center shrink-0">
                <Loader2 className="w-5 h-5 text-violet-600 animate-spin" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Analyzing project request
                </h2>
                <p className="text-sm text-slate-600">
                  {statusMessage ||
                    'Extracting confirmed facts and flagging details that require clarification.'}
                </p>
              </div>
            </div>

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            )}
          </div>

          <ol className="space-y-2.5 mb-8">
            {STAGES.map((stage, idx) => {
              const isDone = idx < stageIndex;
              const isCurrent = idx === stageIndex;
              return (
                <li
                  key={stage}
                  className={`flex items-center gap-3 text-sm transition-colors ${
                    isDone
                      ? 'text-cyan-700 font-medium'
                      : isCurrent
                      ? 'text-indigo-700 font-semibold'
                      : 'text-slate-400'
                  }`}
                >
                  <span className="w-5 h-5 flex items-center justify-center shrink-0">
                    {isDone ? (
                      <Check className="w-4 h-4 text-cyan-600" />
                    ) : isCurrent ? (
                      <Loader2 className="w-3.5 h-3.5 text-violet-600 animate-spin" />
                    ) : (
                      <span className="font-mono text-xs text-slate-400">{idx + 1}</span>
                    )}
                  </span>
                  <span>{stage}</span>
                </li>
              );
            })}
          </ol>

          {/* Structural Skeleton Preview */}
          <div className="pt-6 border-t border-indigo-100/80 space-y-5" aria-hidden="true">
            <div className="space-y-2">
              <div className="h-5 w-1/3 rounded-md bg-indigo-100/80 animate-pulse" />
              <div className="h-3.5 w-3/4 rounded-md bg-slate-100 animate-pulse" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-indigo-100/70">
              {[0, 1, 2, 3].map((slot) => (
                <div key={slot} className="space-y-2">
                  <div className="h-3 w-16 rounded bg-slate-100 animate-pulse" />
                  <div className="h-4 w-28 rounded bg-indigo-100/60 animate-pulse" />
                </div>
              ))}
            </div>
            <div className="space-y-3">
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="h-12 w-full rounded-xl bg-[#F8F7FF] border border-indigo-100/70 animate-pulse"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
