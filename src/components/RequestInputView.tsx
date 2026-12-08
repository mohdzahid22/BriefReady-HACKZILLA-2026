import { useRef, useState } from 'react';
import {
  ArrowRight,
  AlertCircle,
  Eraser,
  FileText,
  Mail,
  MessageSquare,
  PhoneCall,
  ClipboardList,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import type { SourceChannel } from '../types/brief';
import { SAMPLE_REQUESTS } from '../data/sampleRequests';

interface RequestInputViewProps {
  requestText: string;
  sourceChannel: SourceChannel;
  errorMessage: string | null;
  errorDetails?: string | null;
  isSubmitting: boolean;
  onChangeText: (text: string) => void;
  onChangeChannel: (channel: SourceChannel) => void;
  onSubmit: () => void;
}

const CHANNELS: { value: SourceChannel; label: string; icon: typeof Mail }[] = [
  { value: 'Email', label: 'Email', icon: Mail },
  { value: 'Chat Message', label: 'Chat Message', icon: MessageSquare },
  { value: 'Call Notes', label: 'Call Notes', icon: PhoneCall },
  { value: 'Other', label: 'Other', icon: ClipboardList },
];

const SAMPLE_ACCENTS = [
  {
    iconBg: 'bg-violet-50 text-violet-600 ring-violet-200/70',
    hoverBorder: 'hover:border-violet-300',
    hoverTitle: 'group-hover:text-violet-700',
  },
  {
    iconBg: 'bg-cyan-50 text-cyan-600 ring-cyan-200/70',
    hoverBorder: 'hover:border-cyan-300',
    hoverTitle: 'group-hover:text-cyan-700',
  },
  {
    iconBg: 'bg-rose-50 text-rose-500 ring-rose-200/70',
    hoverBorder: 'hover:border-rose-300',
    hoverTitle: 'group-hover:text-rose-600',
  },
];

export function RequestInputView({
  requestText,
  sourceChannel,
  errorMessage,
  errorDetails,
  isSubmitting,
  onChangeText,
  onChangeChannel,
  onSubmit,
}: RequestInputViewProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  const trimmedLength = requestText.trim().length;
  const wordCount = requestText.trim() ? requestText.trim().split(/\s+/).length : 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isSubmitting) {
      e.preventDefault();
      onSubmit();
    }
  };

  const handleUseSample = (text: string, channel: SourceChannel) => {
    onChangeChannel(channel);
    onChangeText(text);
    textareaRef.current?.focus();
  };

  return (
    <div className="relative overflow-hidden">
      {/* Soft ambient gradient orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-violet-400/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-12 right-12 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-56 -left-16 h-64 w-64 rounded-full bg-rose-300/15 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Hero Showcase */}
        <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-6 lg:gap-8 mb-8">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="text-xs font-semibold text-violet-600 mb-2.5 flex items-center gap-2">
              <span>AI Project Brief Review</span>
              <span aria-hidden="true" className="text-indigo-300">
                ·
              </span>
              <span className="text-slate-500 font-medium">Requirements Extraction</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              Turn unstructured client requests into{' '}
              <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent">
                clear, actionable briefs
              </span>
            </h1>

            <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
              Paste any raw email, chat thread, or discovery call note. BriefReady separates
              confirmed requirements from ambiguities and missing details, builds an editable
              deliverables checklist, and drafts targeted client questions.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-cyan-600 shrink-0" />
                Evidence-backed requirements
              </span>
              <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Sparkles className="w-4 h-4 text-violet-600 shrink-0" />
                Inferred scope clearly labelled
              </span>
            </div>
          </div>

          {/* 3D Glass Prism Artwork + Floating Glass Cards */}
          <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[240px]">
            <div className="relative h-full w-full rounded-2xl overflow-hidden border border-white/80 bg-gradient-to-br from-violet-100/70 via-white to-cyan-50/80 shadow-[0_20px_50px_-18px_rgba(79,70,229,0.22)]">
              {!heroImgError ? (
                <img
                  src="/src/assets/images/briefready_hero_prism_1796748383964.jpg"
                  alt="Abstract 3D frosted glass prism illustrating structured clarity emerging from raw light streams"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="h-full w-full bg-gradient-to-br from-violet-200/70 via-indigo-100/70 to-cyan-100/80 flex items-center justify-center p-6"
                >
                  <div className="h-32 w-32 rounded-3xl bg-gradient-to-tr from-violet-500 via-indigo-500 to-cyan-400 opacity-30 blur-xl" />
                </div>
              )}

              {/* Subtle light scrim for crisp floating glass cards */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/25 via-transparent to-white/10"
              />

              {/* Floating Glassmorphism Preview Cards */}
              <div className="absolute bottom-3.5 left-3.5 right-3.5 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-white/88 backdrop-blur-md border border-white/90 px-3 py-2.5 shadow-lg shadow-indigo-950/10 animate-float-slow">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-700">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Confirmed Facts</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">
                    Grounded directly in verbatim client quotes
                  </p>
                </div>

                <div className="rounded-xl bg-white/88 backdrop-blur-md border border-white/90 px-3 py-2.5 shadow-lg shadow-indigo-950/10">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-700">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Gaps &amp; Checklist</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">
                    Flags ambiguities, deliverables &amp; questions
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Luminous Client-Request Input Card */}
        <div className="rounded-2xl bg-white/95 backdrop-blur-xl border border-indigo-100/90 overflow-hidden shadow-[0_24px_60px_-24px_rgba(79,70,229,0.18)]">
          {/* Toolbar Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-indigo-100/80 bg-gradient-to-r from-[#F6F4FF]/90 via-white to-[#F0FAFF]/80">
            <div
              className="flex items-center gap-1.5 flex-wrap"
              role="group"
              aria-label="Request source channel"
            >
              <span className="text-xs font-semibold text-slate-500 mr-1.5 whitespace-nowrap">
                Source
              </span>
              {CHANNELS.map((ch) => {
                const Icon = ch.icon;
                const active = sourceChannel === ch.value;
                return (
                  <button
                    key={ch.value}
                    type="button"
                    onClick={() => onChangeChannel(ch.value)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                      active
                        ? 'bg-white text-indigo-700 ring-1 ring-indigo-200 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-violet-600' : 'text-slate-400'
                      }`}
                    />
                    <span>{ch.label}</span>
                  </button>
                );
              })}
            </div>

            {requestText.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onChangeText('');
                  textareaRef.current?.focus();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Textarea */}
          <div className="p-4 sm:p-6">
            <label htmlFor="client-request-input" className="sr-only">
              Client project request
            </label>
            <textarea
              ref={textareaRef}
              id="client-request-input"
              value={requestText}
              onChange={(e) => onChangeText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isSubmitting}
              rows={8}
              placeholder="Paste the client's email, Slack message, WhatsApp note, or discovery call transcript here...&#10;&#10;Example: 'Hey, we need a faster Shopify store before November with subscription options and a wholesale inquiry page...'"
              className="w-full min-h-[200px] resize-y rounded-xl bg-[#FBFAFF] border border-indigo-100/90 px-4 py-3.5 text-[15px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/12 transition-all disabled:opacity-60"
            />

            {/* Validation / Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-rose-50/90 border border-rose-200/90 px-4 py-3.5 text-sm text-rose-900 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed font-medium">{errorMessage}</span>
                  </div>
                  {requestText.trim().length >= 12 && !isSubmitting && (
                    <button
                      type="button"
                      onClick={onSubmit}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Try Again
                    </button>
                  )}
                </div>
                {errorDetails && (
                  <details className="pl-6 text-xs text-rose-700">
                    <summary className="cursor-pointer hover:text-rose-900 select-none font-medium">
                      Technical details
                    </summary>
                    <pre className="mt-1.5 whitespace-pre-wrap break-words font-mono text-[11px] bg-white/80 border border-rose-200/70 rounded-lg px-3 py-2 text-rose-800">
                      {errorDetails}
                    </pre>
                  </details>
                )}
              </div>
            )}

            {/* Action Footer */}
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                <span>{wordCount} words</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>{trimmedLength.toLocaleString()} chars</span>
                <span aria-hidden="true" className="hidden sm:inline text-slate-300">
                  ·
                </span>
                <span className="hidden sm:inline font-sans text-slate-400">
                  Press Ctrl/Cmd + Enter to generate
                </span>
              </div>

              <button
                type="button"
                onClick={onSubmit}
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:via-indigo-500 hover:to-cyan-400 hover:-translate-y-0.5 active:translate-y-0 transition-all shadow-lg shadow-indigo-500/30 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
              >
                <span>Generate Project Brief</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* Sample Requests for Instant Testing */}
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Try a sample client request
            </h2>
            <span className="text-xs text-slate-500">
              Populates the editor — analyzed live by AI
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SAMPLE_REQUESTS.map((sample, index) => {
              const accent = SAMPLE_ACCENTS[index % SAMPLE_ACCENTS.length];
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleUseSample(sample.text, sample.channel)}
                  className={`group flex flex-col items-start text-left p-4 rounded-2xl bg-white/90 backdrop-blur-md border border-indigo-100/90 ${accent.hoverBorder} hover:shadow-lg hover:shadow-indigo-950/6 hover:-translate-y-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500`}
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                    <span
                      className={`inline-flex items-center justify-center h-6 w-6 rounded-lg ring-1 ${accent.iconBg}`}
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                    </span>
                    <span className="font-medium">{sample.channel}</span>
                  </div>
                  <div
                    className={`font-display text-sm font-bold text-slate-900 ${accent.hoverTitle} transition-colors`}
                  >
                    {sample.label}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    {sample.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean 3-Step First-Time User Guide */}
        <div className="mt-10 pt-8 border-t border-indigo-100/90 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <div className="font-mono text-xs font-semibold text-violet-600 mb-1.5">
              01. Capture
            </div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Preserve the original request
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Your client's verbatim message stays attached to the brief so nothing gets lost in
              translation.
            </p>
          </div>
          <div>
            <div className="font-mono text-xs font-semibold text-cyan-600 mb-1.5">
              02. Separate
            </div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Facts vs. open questions
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Explicit requirements are separated from ambiguous statements and inferred technical
              recommendations needing sign-off.
            </p>
          </div>
          <div>
            <div className="font-mono text-xs font-semibold text-rose-500 mb-1.5">
              03. Act &amp; Export
            </div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Edit, track, and share
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Refine every item, check off deliverables, copy client questions into an email, or
              download the complete brief.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
