import { useState } from 'react';
import {
  Pencil,
  Check,
  X,
  Search,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import type {
  ProjectBrief,
  ConfirmedRequirement,
  UnclearDetail,
} from '../types/brief';
import type { BriefSectionFilter } from './Sidebar';
import { createLocalId } from '../utils/storage';
import { ConfirmedRequirementsSection } from './brief/ConfirmedRequirementsSection';
import { UnclearDetailsSection } from './brief/UnclearDetailsSection';
import { DeliverablesSection } from './brief/DeliverablesSection';
import { ClientQuestionsSection } from './brief/ClientQuestionsSection';
import { OriginalRequestSection } from './brief/OriginalRequestSection';

interface BriefWorkspaceViewProps {
  brief: ProjectBrief;
  activeSection: BriefSectionFilter;
  onChangeSection: (section: BriefSectionFilter) => void;
  onUpdateBrief: (updated: ProjectBrief) => void;
  onCopyQuestionsEmail: () => void;
  onCopyOriginal: () => void;
  onReanalyzeRequest: () => void;
}

const SECTION_TABS: { id: BriefSectionFilter; label: string }[] = [
  { id: 'all', label: 'All Sections' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'unclear', label: 'Unclear & Missing' },
  { id: 'deliverables', label: 'Deliverables' },
  { id: 'questions', label: 'Client Questions' },
  { id: 'original', label: 'Original Request' },
];

function needsClarification(value: string): boolean {
  const lower = value.toLowerCase();
  return lower.includes('not specified') || lower.includes('clarification') || lower.includes('unclear');
}

export function BriefWorkspaceView({
  brief,
  activeSection,
  onChangeSection,
  onUpdateBrief,
  onCopyQuestionsEmail,
  onCopyOriginal,
  onReanalyzeRequest,
}: BriefWorkspaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingHeader, setEditingHeader] = useState(false);

  const [draftTitle, setDraftTitle] = useState(brief.projectTitle);
  const [draftSummary, setDraftSummary] = useState(brief.executiveSummary);
  const [draftClient, setDraftClient] = useState(brief.metadata.clientOrSender);
  const [draftTimeline, setDraftTimeline] = useState(brief.metadata.timeline);
  const [draftBudget, setDraftBudget] = useState(brief.metadata.budget);
  const [draftPlatform, setDraftPlatform] = useState(brief.metadata.targetPlatform);

  const openHeaderEditor = () => {
    setDraftTitle(brief.projectTitle);
    setDraftSummary(brief.executiveSummary);
    setDraftClient(brief.metadata.clientOrSender);
    setDraftTimeline(brief.metadata.timeline);
    setDraftBudget(brief.metadata.budget);
    setDraftPlatform(brief.metadata.targetPlatform);
    setEditingHeader(true);
  };

  const saveHeaderEdits = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateBrief({
      ...brief,
      updatedAt: new Date().toISOString(),
      projectTitle: draftTitle.trim() || 'Untitled Project Brief',
      executiveSummary: draftSummary.trim(),
      metadata: {
        clientOrSender: draftClient.trim() || 'Not specified — requires clarification',
        timeline: draftTimeline.trim() || 'Not specified — requires clarification',
        budget: draftBudget.trim() || 'Not specified — requires clarification',
        targetPlatform: draftPlatform.trim() || 'Not specified — requires clarification',
      },
    });
    setEditingHeader(false);
  };

  const handleMoveToUnclear = (reqItem: ConfirmedRequirement) => {
    const newUnclear: UnclearDetail = {
      id: createLocalId('gap'),
      text: reqItem.text,
      detailType: 'Ambiguous',
      reason: 'Moved from Confirmed Requirements for additional client clarification.',
    };
    onUpdateBrief({
      ...brief,
      updatedAt: new Date().toISOString(),
      confirmedRequirements: brief.confirmedRequirements.filter((r) => r.id !== reqItem.id),
      unclearDetails: [newUnclear, ...brief.unclearDetails],
    });
  };

  const handlePromoteToConfirmed = (gapItem: UnclearDetail) => {
    const newConfirmed: ConfirmedRequirement = {
      id: createLocalId('req'),
      text: gapItem.text,
      category: 'Clarified',
      sourceQuote: 'Confirmed during brief review',
    };
    onUpdateBrief({
      ...brief,
      updatedAt: new Date().toISOString(),
      unclearDetails: brief.unclearDetails.filter((g) => g.id !== gapItem.id),
      confirmedRequirements: [...brief.confirmedRequirements, newConfirmed],
    });
  };

  const completedDeliverables = brief.deliverables.filter((d) => d.completed).length;

  const metadataFields = [
    { label: 'Client / Sender', value: brief.metadata.clientOrSender },
    { label: 'Timeline', value: brief.metadata.timeline },
    { label: 'Budget', value: brief.metadata.budget },
    { label: 'Target Platform', value: brief.metadata.targetPlatform },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Editable Brief Overview Header */}
      <div className="rounded-2xl bg-white/95 backdrop-blur-xl border border-indigo-100/90 shadow-[0_20px_50px_-24px_rgba(79,70,229,0.14)] overflow-hidden">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-violet-600 via-cyan-400 to-rose-400"
        />
        {editingHeader ? (
          <form onSubmit={saveHeaderEdits} className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-bold text-indigo-700">
                Edit Project Overview
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingHeader(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-xs transition-all cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Changes
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Title
              </label>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-base font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Executive Summary
              </label>
              <textarea
                rows={3}
                value={draftSummary}
                onChange={(e) => setDraftSummary(e.target.value)}
                className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-2 text-sm text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Client / Sender
                </label>
                <input
                  type="text"
                  value={draftClient}
                  onChange={(e) => setDraftClient(e.target.value)}
                  className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Timeline</label>
                <input
                  type="text"
                  value={draftTimeline}
                  onChange={(e) => setDraftTimeline(e.target.value)}
                  className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Budget</label>
                <input
                  type="text"
                  value={draftBudget}
                  onChange={(e) => setDraftBudget(e.target.value)}
                  className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Target Platform
                </label>
                <input
                  type="text"
                  value={draftPlatform}
                  onChange={(e) => setDraftPlatform(e.target.value)}
                  className="w-full rounded-lg bg-[#FBFAFF] border border-indigo-200 px-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
                />
              </div>
            </div>
          </form>
        ) : (
          <>
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                    <span className="font-medium text-indigo-700">{brief.sourceChannel}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-cyan-700 font-medium">
                      {brief.confirmedRequirements.length} confirmed
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-amber-700 font-medium">
                      {brief.unclearDetails.length} unclear or missing
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-violet-700 font-medium">
                      {completedDeliverables}/{brief.deliverables.length} deliverables done
                    </span>
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                    {brief.projectTitle}
                  </h1>
                  <p className="mt-2 text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-3xl">
                    {brief.executiveSummary}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={openHeaderEditor}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white hover:bg-indigo-50/70 hover:text-indigo-700 border border-indigo-200/80 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Overview</span>
                  </button>
                  <button
                    type="button"
                    onClick={onReanalyzeRequest}
                    title="Load this original request into the editor to revise or re-run analysis"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white hover:bg-indigo-50/70 hover:text-indigo-700 border border-indigo-200/80 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Edit Source Text</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 4-Column Unboxed Metadata Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-indigo-100/90 border-t border-indigo-100/80 bg-[#F7F6FF]/85">
              {metadataFields.map((field) => {
                const flagged = needsClarification(field.value);
                return (
                  <div key={field.label} className="px-5 py-3.5">
                    <div className="text-xs font-medium text-slate-500 mb-1">{field.label}</div>
                    <div
                      className={`text-sm leading-snug flex items-start gap-1.5 ${
                        flagged ? 'text-amber-700 font-medium' : 'text-slate-900 font-semibold'
                      }`}
                    >
                      {flagged && (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      )}
                      <span>{field.value}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Filter Tabs + Live Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          className="flex items-center gap-1 p-1 rounded-xl bg-white/90 border border-indigo-100/90 shadow-2xs overflow-x-auto"
          role="tablist"
          aria-label="Filter brief sections"
        >
          {SECTION_TABS.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSection(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  active
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter items in this brief..."
            aria-label="Filter items in this brief"
            className="w-full rounded-xl bg-white/95 border border-indigo-100/90 shadow-2xs pl-8 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15"
          />
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-6 pb-8">
        {(activeSection === 'all' || activeSection === 'confirmed') && (
          <ConfirmedRequirementsSection
            items={brief.confirmedRequirements}
            searchQuery={searchQuery}
            onUpdateItems={(confirmedRequirements) =>
              onUpdateBrief({
                ...brief,
                updatedAt: new Date().toISOString(),
                confirmedRequirements,
              })
            }
            onMoveToUnclear={handleMoveToUnclear}
          />
        )}

        {(activeSection === 'all' || activeSection === 'unclear') && (
          <UnclearDetailsSection
            items={brief.unclearDetails}
            searchQuery={searchQuery}
            onUpdateItems={(unclearDetails) =>
              onUpdateBrief({
                ...brief,
                updatedAt: new Date().toISOString(),
                unclearDetails,
              })
            }
            onPromoteToConfirmed={handlePromoteToConfirmed}
          />
        )}

        {(activeSection === 'all' || activeSection === 'deliverables') && (
          <DeliverablesSection
            items={brief.deliverables}
            searchQuery={searchQuery}
            onUpdateItems={(deliverables) =>
              onUpdateBrief({
                ...brief,
                updatedAt: new Date().toISOString(),
                deliverables,
              })
            }
          />
        )}

        {(activeSection === 'all' || activeSection === 'questions') && (
          <ClientQuestionsSection
            items={brief.clientQuestions}
            searchQuery={searchQuery}
            onUpdateItems={(clientQuestions) =>
              onUpdateBrief({
                ...brief,
                updatedAt: new Date().toISOString(),
                clientQuestions,
              })
            }
            onCopyQuestionsEmail={onCopyQuestionsEmail}
          />
        )}

        {(activeSection === 'all' || activeSection === 'original') && (
          <OriginalRequestSection
            originalRequest={brief.originalRequest}
            sourceChannel={brief.sourceChannel}
            createdAt={brief.createdAt}
            onCopyOriginal={onCopyOriginal}
          />
        )}
      </div>
    </div>
  );
}
