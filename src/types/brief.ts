export type SourceChannel = 'Email' | 'Chat Message' | 'Call Notes' | 'Other';

export type UnclearDetailType = 'Ambiguous' | 'Missing Information' | 'Inferred — Needs Confirmation';

export interface ConfirmedRequirement {
  id: string;
  text: string;
  category: string;
  sourceQuote?: string;
}

export interface UnclearDetail {
  id: string;
  text: string;
  detailType: UnclearDetailType;
  reason: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  notes: string;
  completed: boolean;
  isInferred: boolean;
}

export interface ClientQuestion {
  id: string;
  question: string;
  topic: string;
  whyItMatters: string;
}

export interface BriefMetadata {
  clientOrSender: string;
  timeline: string;
  budget: string;
  targetPlatform: string;
}

export interface ProjectBrief {
  id: string;
  createdAt: string;
  updatedAt: string;
  sourceChannel: SourceChannel;
  projectTitle: string;
  executiveSummary: string;
  metadata: BriefMetadata;
  originalRequest: string;
  confirmedRequirements: ConfirmedRequirement[];
  unclearDetails: UnclearDetail[];
  deliverables: DeliverableItem[];
  clientQuestions: ClientQuestion[];
}

export interface AnalyzeBriefRequest {
  requestText: string;
  sourceChannel?: SourceChannel;
}

export interface AnalyzeBriefError {
  error: string;
  code?: string;
  details?: string;
  status?: number;
}
