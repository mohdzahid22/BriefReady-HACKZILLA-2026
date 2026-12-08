import { MessageSquareQuote, Copy } from 'lucide-react';
import type { SourceChannel } from '../../types/brief';

interface OriginalRequestSectionProps {
  originalRequest: string;
  sourceChannel: SourceChannel;
  createdAt: string;
  onCopyOriginal: () => void;
}

export function OriginalRequestSection({
  originalRequest,
  sourceChannel,
  createdAt,
  onCopyOriginal,
}: OriginalRequestSectionProps) {
  const wordCount = originalRequest.trim() ? originalRequest.trim().split(/\s+/).length : 0;
  const formattedDate = (() => {
    try {
      return new Date(createdAt).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  })();

  return (
    <section
      id="section-original"
      aria-labelledby="heading-original"
      className="rounded-2xl bg-white/95 backdrop-blur-xl border border-indigo-100/90 shadow-[0_12px_36px_-18px_rgba(79,70,229,0.12)] overflow-hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 border-b border-indigo-100/80 bg-[#F7F6FF]">
        <div>
          <div className="flex items-center gap-2.5">
            <MessageSquareQuote className="w-4 h-4 text-indigo-500 shrink-0" />
            <h2
              id="heading-original"
              className="font-display text-base font-bold text-slate-900"
            >
              Original Client Request
            </h2>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Preserved verbatim for reference</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-medium text-indigo-700">{sourceChannel}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono tabular-nums">{wordCount} words</span>
            {formattedDate && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="font-mono tabular-nums">{formattedDate}</span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onCopyOriginal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white hover:bg-indigo-50/70 hover:text-indigo-700 border border-indigo-200/80 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>Copy Original</span>
        </button>
      </div>

      <div className="p-5 sm:p-6 bg-[#FAF9FF]">
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 font-sans">
          {originalRequest}
        </div>
      </div>
    </section>
  );
}
