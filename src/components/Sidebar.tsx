import {
  FilePlus2,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ListChecks,
  HelpCircle,
  MessageSquareQuote,
  Trash2,
  Clock,
  X,
} from 'lucide-react';
import type { ProjectBrief } from '../types/brief';
import { BrandMark } from './BrandMark';

export type WorkspaceView = 'input' | 'brief';
export type BriefSectionFilter =
  | 'all'
  | 'confirmed'
  | 'unclear'
  | 'deliverables'
  | 'questions'
  | 'original';

interface SidebarProps {
  activeView: WorkspaceView;
  activeBrief: ProjectBrief | null;
  activeSection: BriefSectionFilter;
  savedBriefs: ProjectBrief[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNewRequest: () => void;
  onSelectBrief: (brief: ProjectBrief) => void;
  onDeleteBrief: (id: string) => void;
  onSelectSection: (section: BriefSectionFilter) => void;
}

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export function Sidebar({
  activeView,
  activeBrief,
  activeSection,
  savedBriefs,
  mobileOpen,
  onCloseMobile,
  onNewRequest,
  onSelectBrief,
  onDeleteBrief,
  onSelectSection,
}: SidebarProps) {
  const completedDeliverables = activeBrief
    ? activeBrief.deliverables.filter((d) => d.completed).length
    : 0;

  const sectionItems: {
    id: BriefSectionFilter;
    label: string;
    count?: string;
    icon: typeof CheckCircle2;
  }[] = activeBrief
    ? [
        {
          id: 'all',
          label: 'Full Brief Overview',
          icon: FileText,
        },
        {
          id: 'confirmed',
          label: 'Confirmed Requirements',
          count: String(activeBrief.confirmedRequirements.length),
          icon: CheckCircle2,
        },
        {
          id: 'unclear',
          label: 'Unclear & Missing',
          count: String(activeBrief.unclearDetails.length),
          icon: AlertTriangle,
        },
        {
          id: 'deliverables',
          label: 'Deliverables Checklist',
          count: `${completedDeliverables}/${activeBrief.deliverables.length}`,
          icon: ListChecks,
        },
        {
          id: 'questions',
          label: 'Client Questions',
          count: String(activeBrief.clientQuestions.length),
          icon: HelpCircle,
        },
        {
          id: 'original',
          label: 'Original Request',
          icon: MessageSquareQuote,
        },
      ]
    : [];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white/90 backdrop-blur-xl border-r border-indigo-100/90">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-indigo-100/80 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewRequest();
            onCloseMobile();
          }}
          className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md"
        >
          <BrandMark />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-indigo-50 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Action */}
      <div className="p-4 border-b border-indigo-100/70 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewRequest();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 hover:from-violet-500 hover:via-indigo-500 hover:to-blue-500 active:scale-[0.99] transition-all shadow-md shadow-indigo-500/25 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          <FilePlus2 className="w-4 h-4 shrink-0" />
          <span>New Project Brief</span>
        </button>
      </div>

      {/* Scrollable Navigation & History */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Current Brief Sections */}
        {activeBrief && (
          <div>
            <div className="px-2.5 mb-2 text-xs font-semibold text-slate-500">
              Current Brief
            </div>
            <nav aria-label="Brief sections" className="space-y-1">
              {sectionItems.map((item) => {
                const Icon = item.icon;
                const isSelected = activeView === 'brief' && activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-all cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                      isSelected
                        ? 'bg-gradient-to-r from-violet-50 to-indigo-50/90 text-indigo-700 font-semibold ring-1 ring-indigo-200/80 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-indigo-50/50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-violet-600' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`font-mono text-xs tabular-nums shrink-0 ${
                          isSelected ? 'text-indigo-600 font-medium' : 'text-slate-400'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Saved Briefs History */}
        <div>
          <div className="flex items-center justify-between px-2.5 mb-2">
            <span className="text-xs font-semibold text-slate-500">Recent Briefs</span>
            {savedBriefs.length > 0 && (
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {savedBriefs.length}
              </span>
            )}
          </div>

          {savedBriefs.length === 0 ? (
            <div className="px-2.5 py-3 text-xs text-slate-500 leading-relaxed">
              Generated briefs are saved locally in this browser for quick access.
            </div>
          ) : (
            <ul className="space-y-1">
              {savedBriefs.map((brief) => {
                const isCurrent = activeView === 'brief' && activeBrief?.id === brief.id;
                return (
                  <li key={brief.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectBrief(brief);
                        onCloseMobile();
                      }}
                      className={`w-full flex flex-col gap-0.5 pl-3 pr-8 py-2 rounded-lg text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                        isCurrent
                          ? 'bg-indigo-50/90 text-slate-900 ring-1 ring-indigo-200/80'
                          : 'text-slate-700 hover:bg-indigo-50/50 hover:text-slate-900'
                      }`}
                    >
                      <span className="text-sm font-medium truncate">
                        {brief.projectTitle}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                        <Clock className="w-3 h-3 shrink-0 text-slate-400" />
                        <span>{formatShortDate(brief.updatedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{brief.sourceChannel}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteBrief(brief.id);
                      }}
                      aria-label={`Delete ${brief.projectTitle}`}
                      title="Delete saved brief"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Quiet Footer */}
      <div className="px-5 py-3.5 border-t border-indigo-100/80 text-xs text-slate-500 shrink-0 bg-[#FAF9FF]/80">
        BriefReady · Project Requirements Review
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl shadow-indigo-950/15">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
