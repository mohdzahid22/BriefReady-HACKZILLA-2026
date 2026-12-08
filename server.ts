import 'dotenv/config';
import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { ProjectBrief, SourceChannel, UnclearDetailType } from './src/types/brief.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION = `You are BriefReady, a senior technical project analyst helping freelancers, independent developers, agencies, and small teams convert raw client messages into structured, actionable project briefs.

STRICT EPISTEMIC & CLASSIFICATION RULES (NON-NEGOTIABLE):
1. ZERO HALLUCINATION & NO INDUSTRY-FEATURE LEAKAGE:
   - NEVER classify an unrequested industry feature as a Confirmed Requirement unless the original client explicitly requested it in their text.
   - Common features you MUST NOT put in "confirmedRequirements" unless explicitly written by the client include: user login/authentication, admin panels, restaurant/merchant/driver portals, live GPS tracking, payment gateways (e.g., Stripe/PayPal), shopping cart, menu browsing, search/filters, ratings/reviews, push notifications, analytics, SEO, hosting, or CMS setup.
   - NEVER invent budgets, deadlines, platforms, tech stacks, user counts, or client decisions.

2. PRESERVE EXPLICIT SUBJECTIVE REQUIREMENTS & VAGUE TIMELINE INTENTIONS:
   - Explicitly stated but subjective requirements (e.g., "modern design", "easy to use", "clean look", "fast") MUST remain in "confirmedRequirements" (with verbatim "sourceQuote") because the client actually requested them — AND must ALSO be flagged in "unclearDetails" with detailType "Ambiguous", explaining what concrete criteria, references, or metrics need clarification.
   - Explicitly stated but vague timeline intentions (e.g., "launch as soon as possible", "launch asap", "before our holiday promo push", "next month") MUST remain in "confirmedRequirements" under category "Timeline" (with verbatim "sourceQuote"), while separately flagging the missing concrete launch date ONCE in "unclearDetails" with detailType "Missing Information".

3. VERBATIM EVIDENCE & CONSOLIDATION FOR CONFIRMED REQUIREMENTS:
   - Every entry in "confirmedRequirements" MUST include an exact, verbatim phrase copied directly from the original client request in "sourceQuote".
   - Deduplicate and consolidate overlapping confirmed requirements into a single clear statement without losing any detail.

4. STRICT 3-WAY CLASSIFICATION & NO REPETITION IN "unclearDetails":
   Use the exact, mutually exclusive "detailType" and NEVER repeat the same missing fact twice across entries:
   - "Missing Information": Important project facts omitted from the message (e.g., budget not stated, exact target launch date not provided, target OS/platform unspecified, content ownership unmentioned). Record each missing fact ONLY ONCE — do not create a second "Ambiguous" entry that repeats the same missing date or platform.
   - "Ambiguous": Explicitly requested subjective or vague qualitative phrasing (e.g., "modern design", "easy to use", "cleaner store", "order food quickly") that requires concrete design/UX criteria or acceptance benchmarks.
   - "Inferred — Needs Confirmation": Proposed technical recommendations not explicitly requested by the client (e.g., backend architecture, database design, authentication, payment integration, third-party merchant/driver portals, hosting, QA).

5. STRICT DELIVERABLE SCOPING & SEPARATION:
   - Set "isInferred": false ONLY for deliverables directly and explicitly requested by the client.
   - NEVER add extra unrequested functionality inside the title or notes of an explicitly requested deliverable (for example, if the client only requested ordering food, do NOT mention browsing menus, search, cart, or tracking inside that confirmed deliverable).
   - Keep all technical recommendations — such as backend architecture, database design, user authentication, payment integration, third-party portals, hosting/deployment, wireframes, and QA — strictly labelled with "isInferred": true (proposed recommendations requiring client approval, never client-approved deliverables).

6. NON-REPETITIVE SUMMARY & METADATA:
   - For "metadata" ("clientOrSender", "timeline", "budget", "targetPlatform"): ONLY report values explicitly present in the client text; if omitted, output exactly "Not specified — requires clarification".
   - Keep "executiveSummary" concise (2 sentences max) summarizing the explicitly stated goal without repeating the full list of missing details already captured in metadata and unclearDetails.

7. CLIENT QUESTIONS:
   - Write concrete, polite, non-redundant discovery questions that resolve the biggest open gaps, ambiguities, and proposed technical recommendations before work begins.`;

const BRIEF_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    projectTitle: {
      type: Type.STRING,
      description: 'A clear, concise factual title for the project (4 to 8 words).',
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        'A concise 1-2 sentence strictly factual summary of the client request without repeating every missing detail listed below.',
    },
    metadata: {
      type: Type.OBJECT,
      properties: {
        clientOrSender: {
          type: Type.STRING,
          description:
            'Client name, company, or role ONLY if explicitly stated, else "Not specified — requires clarification".',
        },
        timeline: {
          type: Type.STRING,
          description:
            'Explicit timeline/urgency phrase if stated (e.g., "ASAP — exact date unspecified" or "Before holiday promo"), else "Not specified — requires clarification".',
        },
        budget: {
          type: Type.STRING,
          description:
            'Budget or pricing constraint ONLY if explicitly stated (never invented), else "Not specified — requires clarification".',
        },
        targetPlatform: {
          type: Type.STRING,
          description:
            'Target web, mobile, Shopify, WordPress, or OS ONLY if explicitly stated, else "Not specified — requires clarification".',
        },
      },
      required: ['clientOrSender', 'timeline', 'budget', 'targetPlatform'],
    },
    confirmedRequirements: {
      type: Type.ARRAY,
      description:
        'Deduplicated requirements explicitly stated in the original client text—including stated subjective preferences (e.g., "modern design", "easy to use") and stated timeline intentions (e.g., "launch asap"). Never include unrequested features. Every item must have an exact verbatim sourceQuote.',
      items: {
        type: Type.OBJECT,
        properties: {
          text: {
            type: Type.STRING,
            description:
              'Clear, non-redundant statement of the explicitly stated requirement, strictly matching what the client wrote without adding extra capabilities.',
          },
          category: {
            type: Type.STRING,
            description:
              'Short category such as Scope, Design, Technical, Content, Timeline, Budget, or Business Goal.',
          },
          sourceQuote: {
            type: Type.STRING,
            description:
              'Exact verbatim phrase copied from the original client request directly proving this requirement.',
          },
        },
        required: ['text', 'category', 'sourceQuote'],
      },
    },
    unclearDetails: {
      type: Type.ARRAY,
      description:
        'Non-repetitive list separating Missing Information (each missing fact listed once), Ambiguous subjective phrases (explaining what needs clarification), and Inferred technical recommendations needing client confirmation.',
      items: {
        type: Type.OBJECT,
        properties: {
          text: {
            type: Type.STRING,
            description: 'Concise description of the missing fact, ambiguous phrase, or proposed technical recommendation.',
          },
          detailType: {
            type: Type.STRING,
            description:
              'Must be exactly one of: "Missing Information", "Ambiguous", or "Inferred — Needs Confirmation".',
          },
          reason: {
            type: Type.STRING,
            description:
              'Brief explanation of what needs clarification or client approval before starting work.',
          },
        },
        required: ['text', 'detailType', 'reason'],
      },
    },
    deliverables: {
      type: Type.ARRAY,
      description:
        'Actionable deliverables separating explicitly requested outputs (isInferred: false, strictly limited to explicitly mentioned features with no added sub-features) from inferred/proposed technical recommendations (isInferred: true).',
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Short, non-duplicate actionable deliverable name.',
          },
          notes: {
            type: Type.STRING,
            description:
              'For explicit deliverables: scope strictly matching what the client asked for (zero unrequested features). For inferred deliverables: clearly note it is a proposed technical recommendation requiring client confirmation.',
          },
          isInferred: {
            type: Type.BOOLEAN,
            description:
              'False ONLY if explicitly requested by the client; true for any proposed technical recommendation (backend architecture, databases, authentication, payment integration, third-party portals, hosting, QA, wireframes).',
          },
        },
        required: ['title', 'notes', 'isInferred'],
      },
    },
    clientQuestions: {
      type: Type.ARRAY,
      description: 'Specific, practical, non-redundant questions to ask the client before starting the project.',
      items: {
        type: Type.OBJECT,
        properties: {
          question: {
            type: Type.STRING,
            description: 'Direct, polite question ready to send to the client.',
          },
          topic: {
            type: Type.STRING,
            description: 'Topic area such as Scope, Timeline, Budget, Design, Technical, or Content.',
          },
          whyItMatters: {
            type: Type.STRING,
            description:
              'One concise sentence explaining how the answer impacts scope, effort, or estimate.',
          },
        },
        required: ['question', 'topic', 'whyItMatters'],
      },
    },
  },
  required: [
    'projectTitle',
    'executiveSummary',
    'metadata',
    'confirmedRequirements',
    'unclearDetails',
    'deliverables',
    'clientQuestions',
  ],
};

interface ModelCandidate {
  model: string;
  thinkingLevel?: ThinkingLevel;
  label: string;
}

// Maximum of 3 attempts using free-tier supported Gemini models with exponential backoff
// strictly for temporary HTTP 503 (UNAVAILABLE) and HTTP 429 (RESOURCE_EXHAUSTED) errors.
const MODEL_CANDIDATES: ModelCandidate[] = [
  { model: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
  { model: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
  { model: 'gemini-3.1-flash-lite', label: 'Gemini Flash Lite' },
];

const BASE_BACKOFF_MS = 1500;
const PER_ATTEMPT_TIMEOUT_MS = 25000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeDetailType(value: unknown): UnclearDetailType {
  if (
    value === 'Ambiguous' ||
    value === 'Missing Information' ||
    value === 'Inferred — Needs Confirmation'
  ) {
    return value;
  }
  const str = String(value ?? '').toLowerCase();
  if (str.includes('infer')) return 'Inferred — Needs Confirmation';
  if (str.includes('ambig')) return 'Ambiguous';
  return 'Missing Information';
}

function normalizeChannel(value: unknown): SourceChannel {
  if (value === 'Email' || value === 'Chat Message' || value === 'Call Notes' || value === 'Other') {
    return value;
  }
  return 'Email';
}

function cleanString(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function parseApiErrorDetails(err: unknown): {
  status: number;
  apiStatus: string;
  rawMessage: string;
} {
  const errorObj = err as { status?: number; message?: string; code?: number };
  let status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
  let apiStatus = '';
  let rawMessage = errorObj?.message ?? 'Unknown Gemini API error';

  // @google/genai often embeds a JSON string inside err.message
  const trimmed = rawMessage.trim();
  if (trimmed.startsWith('{')) {
    try {
      const outer = JSON.parse(trimmed) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (outer?.error) {
        if (typeof outer.error.code === 'number') status = outer.error.code;
        if (typeof outer.error.status === 'string') apiStatus = outer.error.status;
        if (typeof outer.error.message === 'string') {
          const innerMsg = outer.error.message.trim();
          if (innerMsg.startsWith('{')) {
            try {
              const inner = JSON.parse(innerMsg) as {
                error?: { code?: number; message?: string; status?: string };
              };
              if (inner?.error?.message) rawMessage = inner.error.message;
              if (inner?.error?.status) apiStatus = inner.error.status;
              if (typeof inner?.error?.code === 'number') status = inner.error.code;
            } catch {
              rawMessage = innerMsg;
            }
          } else {
            rawMessage = innerMsg;
          }
        }
      }
    } catch {
      // Keep rawMessage as-is
    }
  }

  return { status, apiStatus, rawMessage };
}

function isRetryableGeminiError(status: number, apiStatus: string, rawMessage: string): boolean {
  // Never retry permanent client/auth/config errors (400, 401, 403, 404, etc.)
  if (status >= 400 && status < 500 && status !== 429) {
    return false;
  }
  if (status === 503 || status === 429) {
    return true;
  }
  const upperStatus = apiStatus.toUpperCase();
  if (upperStatus === 'UNAVAILABLE' || upperStatus === 'RESOURCE_EXHAUSTED') {
    return true;
  }
  const lower = rawMessage.toLowerCase();
  return (
    lower.includes('high demand') ||
    lower.includes('temporarily unavailable') ||
    lower.includes('timed out')
  );
}

function extractJsonPayload(rawText: string): string {
  const trimmed = rawText.trim();
  // Strip accidental markdown code fences if present
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  // Fallback: locate outermost JSON object braces
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'should',
  'must', 'need', 'needs', 'want', 'wants', 'into', 'onto', 'about', 'their',
  'your', 'our', 'are', 'was', 'were', 'has', 'had', 'can', 'could', 'would',
  'also', 'very', 'more', 'most', 'some', 'such', 'able', 'make', 'like',
]);

function normalizeForComparison(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’"`“”]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function significantTokens(text: string): Set<string> {
  const tokens = normalizeForComparison(text)
    .split(' ')
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(tokens);
}

function tokenOverlapRatio(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const t of a) {
    if (b.has(t)) shared++;
  }
  const minSize = Math.min(a.size, b.size);
  const unionSize = a.size + b.size - shared;
  // Detect both near-identical sets (Jaccard) and strict subsets (containment)
  return Math.max(shared / unionSize, shared / minSize);
}

function hasDirectSourceEvidence(sourceQuote: string, originalRequest: string): boolean {
  const normQuote = normalizeForComparison(sourceQuote);
  const normOriginal = normalizeForComparison(originalRequest);
  if (!normQuote || !normOriginal) return false;

  // 1. Direct normalized substring match (handles minor punctuation/case differences)
  if (normQuote.length >= 4 && normOriginal.includes(normQuote)) {
    return true;
  }

  // 2. Check ellipsis-separated verbatim fragments (e.g., "monthly subscriptions ... wholesale form")
  const segments = sourceQuote
    .split(/\.\.\.|…/)
    .map((s) => normalizeForComparison(s))
    .filter((s) => s.length >= 4);
  if (segments.length > 1 && segments.every((seg) => normOriginal.includes(seg))) {
    return true;
  }

  // 3. Fallback token grounding: >= 80% of significant quote words must appear verbatim in original
  const quoteTokens = significantTokens(sourceQuote);
  if (quoteTokens.size < 2) return false;
  const origTokens = significantTokens(originalRequest);
  let matched = 0;
  for (const tok of quoteTokens) {
    if (origTokens.has(tok)) matched++;
  }
  return matched / quoteTokens.size >= 0.8;
}

const INFERRED_TECH_PATTERNS = [
  /\bbackend\s+(api|architecture|service|infrastructure|server)\b/i,
  /\bdatabase\s+(schema|design|architecture|modeling|setup)\b/i,
  /\b(user\s+)?authentication\b|\baccount\s+management\b|\blogin\s+system\b/i,
  /\bpayment\s+(gateway|integration|processing)\b/i,
  /\b(merchant|restaurant|vendor|driver|courier|partner|third[- ]party)\s+(portal|dashboard|panel)\b/i,
  /\b(ci\/cd|devops|cloud\s+infrastructure|deployment\s+pipeline|qa\s+testing|automated\s+testing)\b/i,
];

function isExplicitlyMentionedInRequest(phrase: string, originalRequest: string): boolean {
  const normOriginal = normalizeForComparison(originalRequest);
  const tokens = significantTokens(phrase);
  if (tokens.size === 0) return false;
  let hits = 0;
  for (const tok of tokens) {
    if (normOriginal.includes(tok)) hits++;
  }
  return hits / tokens.size >= 0.6;
}

function looksLikeUnrequestedInferredTechDeliverable(
  title: string,
  notes: string,
  originalRequest: string
): boolean {
  const combined = `${title} ${notes}`;
  for (const pattern of INFERRED_TECH_PATTERNS) {
    const match = combined.match(pattern);
    if (match && !isExplicitlyMentionedInRequest(match[0], originalRequest)) {
      return true;
    }
  }
  return false;
}

function hasBudgetSignalInRequest(originalRequest: string): boolean {
  return /([$€£¥₹]|\b\d+\s*k\b|\bbudget\b|\bcost\b|\bprice\b|\bpricing\b|\busd\b|\beur\b|\bgbp\b|\binr\b|\bthousand\b)/i.test(
    originalRequest
  );
}

const UNCLEAR_SORT_ORDER: Record<UnclearDetailType, number> = {
  'Missing Information': 0,
  Ambiguous: 1,
  'Inferred — Needs Confirmation': 2,
};

function buildNormalizedBrief(
  parsed: Record<string, unknown>,
  originalRequest: string,
  sourceChannel: SourceChannel
): ProjectBrief {
  const now = new Date().toISOString();
  const meta = (parsed.metadata ?? {}) as Record<string, unknown>;
  const fallbackMeta = 'Not specified — requires clarification';

  const confirmedList = Array.isArray(parsed.confirmedRequirements)
    ? parsed.confirmedRequirements
    : [];
  const unclearList = Array.isArray(parsed.unclearDetails) ? parsed.unclearDetails : [];
  const deliverablesList = Array.isArray(parsed.deliverables) ? parsed.deliverables : [];
  const questionsList = Array.isArray(parsed.clientQuestions) ? parsed.clientQuestions : [];

  const demotedToInferred: {
    id: string;
    text: string;
    detailType: UnclearDetailType;
    reason: string;
  }[] = [];

  // 1. Validate direct verbatim evidence & consolidate duplicate/overlapping confirmed requirements
  const confirmedRequirements: ProjectBrief['confirmedRequirements'] = [];
  for (const item of confirmedList) {
    const rec = item as Record<string, unknown>;
    const text = cleanString(rec.text);
    if (!text) continue;
    const category = cleanString(rec.category, 'Scope');
    const sourceQuote = cleanString(rec.sourceQuote);

    // Enforce direct verbatim evidence from the original client request
    if (!sourceQuote || !hasDirectSourceEvidence(sourceQuote, originalRequest)) {
      demotedToInferred.push({
        id: createId('gap'),
        text,
        detailType: 'Inferred — Needs Confirmation',
        reason:
          'Not explicitly stated in the original client request — moved here for client confirmation.',
      });
      continue;
    }

    // Detect duplicate or heavily overlapping confirmed requirements and consolidate without losing detail
    const candidateTokens = significantTokens(text);
    const normQuote = normalizeForComparison(sourceQuote);
    const existingMatch = confirmedRequirements.find((existing) => {
      const existingTokens = significantTokens(existing.text);
      const textOverlap = tokenOverlapRatio(candidateTokens, existingTokens);
      const sameQuote =
        normQuote.length >= 6 &&
        normalizeForComparison(existing.sourceQuote ?? '') === normQuote;
      return textOverlap >= 0.72 || (sameQuote && textOverlap >= 0.45);
    });

    if (existingMatch) {
      // Keep the more detailed phrasing if the new one contains strictly more information
      if (text.length > existingMatch.text.length && tokenOverlapRatio(significantTokens(existingMatch.text), candidateTokens) >= 0.72) {
        existingMatch.text = text;
      }
      if (
        sourceQuote &&
        existingMatch.sourceQuote &&
        !normalizeForComparison(existingMatch.sourceQuote).includes(normQuote) &&
        sourceQuote.length > existingMatch.sourceQuote.length
      ) {
        existingMatch.sourceQuote = sourceQuote;
      }
      continue;
    }

    confirmedRequirements.push({
      id: createId('req'),
      text,
      category,
      sourceQuote,
    });
  }

  // 2. Normalize, deduplicate, and cleanly group unclearDetails (Missing -> Ambiguous -> Inferred)
  const rawUnclear: ProjectBrief['unclearDetails'] = [
    ...unclearList
      .map((item) => {
        const rec = item as Record<string, unknown>;
        const text = cleanString(rec.text);
        if (!text) return null;
        return {
          id: createId('gap'),
          text,
          detailType: normalizeDetailType(rec.detailType),
          reason: cleanString(rec.reason, 'Requires client confirmation before work begins.'),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null),
    ...demotedToInferred,
  ];

  const isMissingLaunchDateItem = (item: { text: string; reason: string }) =>
    /\b(launch\s*date|deadline|calendar\s*date|target\s*date|launch\s*asap|timeline\s*requirement)\b/i.test(
      `${item.text} ${item.reason}`
    );

  const isMissingBudgetItem = (item: { text: string; reason: string }) =>
    /\b(budget|cost\s*limit|pricing\s*range|financial\s*allocation)\b/i.test(
      `${item.text} ${item.reason}`
    );

  // Sort Missing Information first so topic-level dedupe preserves the Missing Information entry over redundant Ambiguous repeats
  rawUnclear.sort(
    (a, b) => UNCLEAR_SORT_ORDER[a.detailType] - UNCLEAR_SORT_ORDER[b.detailType]
  );

  const unclearDetails: ProjectBrief['unclearDetails'] = [];
  let hasLaunchDateGap = false;
  let hasBudgetGap = false;

  for (const item of rawUnclear) {
    const tokens = significantTokens(item.text);
    const duplicate = unclearDetails.some(
      (existing) => tokenOverlapRatio(tokens, significantTokens(existing.text)) >= 0.72
    );
    if (duplicate) continue;

    if (item.detailType !== 'Inferred — Needs Confirmation') {
      if (isMissingLaunchDateItem(item)) {
        if (hasLaunchDateGap) continue;
        hasLaunchDateGap = true;
      }
      if (isMissingBudgetItem(item)) {
        if (hasBudgetGap) continue;
        hasBudgetGap = true;
      }
    }

    unclearDetails.push(item);
  }

  // 3. Deduplicate deliverables & enforce strict separation of confirmed vs. inferred technical deliverables
  const deliverables: ProjectBrief['deliverables'] = [];
  for (const item of deliverablesList) {
    const rec = item as Record<string, unknown>;
    const title = cleanString(rec.title);
    if (!title) continue;
    const notes = cleanString(rec.notes);
    let isInferred = Boolean(rec.isInferred);

    if (!isInferred && looksLikeUnrequestedInferredTechDeliverable(title, notes, originalRequest)) {
      isInferred = true;
    }

    const titleTokens = significantTokens(title);
    const duplicate = deliverables.some(
      (existing) => tokenOverlapRatio(titleTokens, significantTokens(existing.title)) >= 0.75
    );
    if (duplicate) continue;

    deliverables.push({
      id: createId('del'),
      title,
      notes,
      completed: false,
      isInferred,
    });
  }
  // Always keep explicitly requested deliverables cleanly separated above inferred recommendations
  deliverables.sort((a, b) => Number(a.isInferred) - Number(b.isInferred));

  // 4. Deduplicate client questions
  const clientQuestions: ProjectBrief['clientQuestions'] = [];
  for (const item of questionsList) {
    const rec = item as Record<string, unknown>;
    const question = cleanString(rec.question);
    if (!question) continue;
    const qTokens = significantTokens(question);
    const duplicate = clientQuestions.some(
      (existing) => tokenOverlapRatio(qTokens, significantTokens(existing.question)) >= 0.78
    );
    if (duplicate) continue;
    clientQuestions.push({
      id: createId('q'),
      question,
      topic: cleanString(rec.topic, 'Scope'),
      whyItMatters: cleanString(rec.whyItMatters),
    });
  }

  // 5. Prevent invented budget values when original request contains no budget/price mention
  const rawBudget = cleanString(meta.budget, fallbackMeta);
  const safeBudget =
    rawBudget !== fallbackMeta && !hasBudgetSignalInRequest(originalRequest)
      ? fallbackMeta
      : rawBudget;

  return {
    id: createId('brief'),
    createdAt: now,
    updatedAt: now,
    sourceChannel,
    projectTitle: cleanString(parsed.projectTitle, 'Untitled Project Brief'),
    executiveSummary: cleanString(
      parsed.executiveSummary,
      'Summary could not be determined automatically — review the original request below.'
    ),
    metadata: {
      clientOrSender: cleanString(meta.clientOrSender, fallbackMeta),
      timeline: cleanString(meta.timeline, fallbackMeta),
      budget: safeBudget,
      targetPlatform: cleanString(meta.targetPlatform, fallbackMeta),
    },
    originalRequest,
    confirmedRequirements,
    unclearDetails,
    deliverables,
    clientQuestions,
  };
}

function sleepWithAbort(ms: number, isAborted: () => boolean): Promise<void> {
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      if (isAborted() || Date.now() - start >= ms) {
        resolve();
        return;
      }
      setTimeout(tick, Math.min(250, ms - (Date.now() - start)));
    };
    tick();
  });
}

async function generateBriefWithFallback(
  ai: GoogleGenAI,
  prompt: string,
  isAborted: () => boolean,
  onStatus?: (message: string) => void
): Promise<{ text: string; modelUsed: string }> {
  let lastError: unknown;
  const maxAttempts = MODEL_CANDIDATES.length; // 3 attempts max

  for (let i = 0; i < maxAttempts; i++) {
    if (isAborted()) {
      throw new Error('CLIENT_ABORTED');
    }

    const candidate = MODEL_CANDIDATES[i];
    if (i === 0) {
      onStatus?.('Extracting confirmed requirements and open gaps with Gemini...');
    }

    const attemptController = new AbortController();
    const timeoutId = setTimeout(() => attemptController.abort(), PER_ATTEMPT_TIMEOUT_MS);

    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: candidate.model,
          contents: prompt,
          config: {
            abortSignal: attemptController.signal,
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: BRIEF_RESPONSE_SCHEMA,
            ...(candidate.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
              : {}),
          },
        }),
        new Promise<never>((_resolve, reject) => {
          attemptController.signal.addEventListener(
            'abort',
            () => {
              const timeoutErr = new Error('Gemini request timed out while experiencing high demand.') as Error & {
                status?: number;
              };
              timeoutErr.status = 503;
              reject(timeoutErr);
            },
            { once: true }
          );
        }),
      ]);

      clearTimeout(timeoutId);
      const text = (response.text ?? '').trim();
      if (text) {
        return { text, modelUsed: candidate.model };
      }

      lastError = new Error(`Model ${candidate.model} returned an empty response.`);
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err;
      const { status, apiStatus, rawMessage } = parseApiErrorDetails(err);
      console.error(
        `[BriefReady] Attempt ${i + 1}/${maxAttempts} (${candidate.model}) failed [${status} ${apiStatus}]: ${rawMessage}`
      );

      // Immediately fail on permanent errors (invalid API key, 400 malformed request, 404, etc.)
      if (!isRetryableGeminiError(status, apiStatus, rawMessage)) {
        throw err;
      }

      if (i < maxAttempts - 1 && !isAborted()) {
        onStatus?.(`Gemini is busy. Retrying your request... (Attempt ${i + 2} of ${maxAttempts})`);
        const backoffMs = BASE_BACKOFF_MS * Math.pow(2, i); // 1.5s, then 3.0s
        const jitterMs = Math.floor(Math.random() * 300);
        await sleepWithAbort(backoffMs + jitterMs, isAborted);
      }
    }
  }

  throw lastError;
}

const ANALYZE_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const ANALYZE_RATE_LIMIT_MAX = 10; // max requests per IP per window
const ANALYZE_MAX_CONCURRENT_PER_IP = 2;
const MAX_TRACKED_IPS = 5000;

interface RateLimitBucket {
  timestamps: number[];
  activeRequests: number;
}

const analyzeRateBuckets = new Map<string, RateLimitBucket>();

function pruneRateLimitBuckets(now: number): void {
  for (const [ip, bucket] of analyzeRateBuckets.entries()) {
    bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < ANALYZE_RATE_LIMIT_WINDOW_MS);
    if (bucket.timestamps.length === 0 && bucket.activeRequests <= 0) {
      analyzeRateBuckets.delete(ip);
    }
  }
}

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function analyzeRateLimitMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const now = Date.now();
  if (analyzeRateBuckets.size > MAX_TRACKED_IPS) {
    pruneRateLimitBuckets(now);
  }

  const clientIp = getClientIp(req);
  let bucket = analyzeRateBuckets.get(clientIp);
  if (!bucket) {
    bucket = { timestamps: [], activeRequests: 0 };
    analyzeRateBuckets.set(clientIp, bucket);
  }

  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < ANALYZE_RATE_LIMIT_WINDOW_MS);

  const oldestTimestamp = bucket.timestamps[0];
  const resetAtMs = oldestTimestamp
    ? oldestTimestamp + ANALYZE_RATE_LIMIT_WINDOW_MS
    : now + ANALYZE_RATE_LIMIT_WINDOW_MS;
  const resetSeconds = Math.max(1, Math.ceil((resetAtMs - now) / 1000));

  if (bucket.activeRequests >= ANALYZE_MAX_CONCURRENT_PER_IP) {
    res.setHeader('RateLimit-Limit', String(ANALYZE_RATE_LIMIT_MAX));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, ANALYZE_RATE_LIMIT_MAX - bucket.timestamps.length)));
    res.setHeader('RateLimit-Reset', String(resetSeconds));
    res.setHeader('Retry-After', '5');
    res.status(429).json({
      error:
        'Too many simultaneous brief requests are in progress. Please wait for your current request to finish and try again.',
      code: 'TOO_MANY_CONCURRENT_REQUESTS',
    });
    return;
  }

  if (bucket.timestamps.length >= ANALYZE_RATE_LIMIT_MAX) {
    res.setHeader('RateLimit-Limit', String(ANALYZE_RATE_LIMIT_MAX));
    res.setHeader('RateLimit-Remaining', '0');
    res.setHeader('RateLimit-Reset', String(resetSeconds));
    res.setHeader('Retry-After', String(resetSeconds));
    res.status(429).json({
      error:
        'Too many project brief requests from this connection. Please wait a few minutes before trying again.',
      code: 'CLIENT_RATE_LIMITED',
    });
    return;
  }

  bucket.timestamps.push(now);
  bucket.activeRequests += 1;

  const remaining = Math.max(0, ANALYZE_RATE_LIMIT_MAX - bucket.timestamps.length);
  res.setHeader('RateLimit-Limit', String(ANALYZE_RATE_LIMIT_MAX));
  res.setHeader('RateLimit-Remaining', String(remaining));
  res.setHeader('RateLimit-Reset', String(resetSeconds));

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    bucket.activeRequests = Math.max(0, bucket.activeRequests - 1);
  };

  res.on('finish', release);
  res.on('close', release);
  next();
}

function buildErrorResponse(err: unknown): {
  httpStatus: number;
  error: string;
  code: string;
  details?: string;
  internalLog: string;
} {
  const { status, apiStatus, rawMessage } = parseApiErrorDetails(err);
  const internalLog = `HTTP ${status}${apiStatus ? ` (${apiStatus})` : ''}: ${rawMessage}`;
  const devDetails = !isProduction ? internalLog : undefined;

  if (
    status === 403 ||
    (status === 400 && rawMessage.toLowerCase().includes('api key')) ||
    apiStatus === 'PERMISSION_DENIED'
  ) {
    return {
      httpStatus: 403,
      error: isProduction
        ? 'The AI analysis service is temporarily unavailable. Please try again later.'
        : 'Unable to authenticate with the Gemini API. Please check your GEMINI_API_KEY in Settings > Secrets.',
      code: 'API_KEY_INVALID',
      details: devDetails,
      internalLog,
    };
  }

  if (status === 404 || apiStatus === 'NOT_FOUND') {
    return {
      httpStatus: 404,
      error: isProduction
        ? 'The AI analysis service is temporarily unavailable. Please try again later.'
        : 'The configured Gemini model could not be found. Check server model configuration and try again.',
      code: 'MODEL_NOT_FOUND',
      details: devDetails,
      internalLog,
    };
  }

  if (status === 429 || apiStatus === 'RESOURCE_EXHAUSTED') {
    return {
      httpStatus: 429,
      error: isProduction
        ? 'The AI analysis service is temporarily busy. Please wait a moment and try again.'
        : 'The Gemini API quota or rate limit was reached. Wait a moment and retry, or select a billing-enabled API key in Settings > Secrets for higher quota.',
      code: 'RATE_LIMITED',
      details: devDetails,
      internalLog,
    };
  }

  if (status === 503 || apiStatus === 'UNAVAILABLE' || rawMessage.toLowerCase().includes('high demand')) {
    return {
      httpStatus: 503,
      error: isProduction
        ? 'The AI analysis service is temporarily experiencing high demand. Please wait a few seconds and click "Try Again".'
        : 'Gemini models are temporarily overloaded due to high demand. Wait a few seconds and click "Try Again", or configure a billing-enabled API key in Settings > Secrets for priority capacity.',
      code: 'MODEL_OVERLOADED',
      details: devDetails,
      internalLog,
    };
  }

  return {
    httpStatus: 502,
    error: isProduction
      ? 'Unable to complete the project brief analysis right now. Please try again shortly.'
      : `Gemini analysis failed: ${rawMessage}`,
    code: 'AI_REQUEST_FAILED',
    details: devDetails,
    internalLog,
  };
}

function resolveTrustProxy(rawValue: string | undefined): boolean | number | string {
  const trimmed = rawValue?.trim();
  if (!trimmed || trimmed.toLowerCase() === 'false' || trimmed === '0') {
    return false;
  }
  // Never allow wildcard `trust proxy = true`, which trusts arbitrary client-spoofed X-Forwarded-For headers
  if (trimmed.toLowerCase() === 'true') {
    console.warn(
      '[BriefReady] Ignoring unsafe TRUST_PROXY=true. Specify an exact hop count (e.g., TRUST_PROXY=1) or trusted subnet instead.'
    );
    return false;
  }
  if (/^\d+$/.test(trimmed)) {
    const hops = Number.parseInt(trimmed, 10);
    return hops > 0 ? hops : false;
  }
  return trimmed;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', resolveTrustProxy(process.env.TRUST_PROXY));

  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (!req.path.startsWith('/api')) {
        next(err);
        return;
      }
      const bodyErr = err as { type?: string; status?: number };
      if (bodyErr?.type === 'entity.too.large') {
        res.status(413).json({
          error: 'Request payload is too large. Please shorten the submitted text and try again.',
          code: 'PAYLOAD_TOO_LARGE',
        });
        return;
      }
      if (bodyErr?.type === 'entity.parse.failed' || bodyErr?.status === 400) {
        res.status(400).json({
          error: 'Invalid JSON request payload.',
          code: 'INVALID_JSON',
        });
        return;
      }
      next(err);
    }
  );

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ status: 'ok' });
  });

  app.post('/api/analyze-brief', analyzeRateLimitMiddleware, async (req, res) => {
    if (!req.is('application/json')) {
      res.status(415).json({
        error: 'Content-Type must be application/json.',
        code: 'UNSUPPORTED_MEDIA_TYPE',
      });
      return;
    }

    const wantsStream = (req.headers.accept ?? '').includes('application/x-ndjson');

    const exactOriginalText = typeof req.body?.requestText === 'string' ? req.body.requestText : '';
    const trimmedText = exactOriginalText.trim();
    const sourceChannel = normalizeChannel(req.body?.sourceChannel);

    if (!trimmedText) {
      res.status(400).json({
        error: 'Please paste a client project request before generating a brief.',
        code: 'EMPTY_INPUT',
      });
      return;
    }

    if (trimmedText.length < 12) {
      res.status(400).json({
        error:
          'The request is too short to analyze. Please paste at least a sentence or two from the client.',
        code: 'INPUT_TOO_SHORT',
      });
      return;
    }

    if (trimmedText.length > 30000) {
      res.status(400).json({
        error:
          'The request exceeds the 30,000-character limit. Please trim extraneous email threads and try again.',
        code: 'INPUT_TOO_LONG',
      });
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch {
      console.error('[BriefReady] GEMINI_API_KEY is missing or still set to placeholder.');
      res.status(503).json({
        error: isProduction
          ? 'The AI analysis service is temporarily unavailable. Please try again later.'
          : 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets and retry.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const userPrompt = `Analyze the following raw client project request received via ${sourceChannel}.
Follow all rules strictly:
- Only place explicitly stated facts in confirmedRequirements, each with an exact verbatim sourceQuote from the text below.
- Consolidate duplicate or overlapping confirmed requirements without losing any detail.
- Never classify unrequested industry-standard features as confirmed requirements.
- Clearly separate Missing Information, Ambiguous statements, and Inferred technical recommendations.
- Mark inferred technical/supporting deliverables with isInferred: true.
- Never invent budgets, deadlines, platforms, features, or client decisions.

--- ORIGINAL CLIENT REQUEST START ---
${exactOriginalText}
--- ORIGINAL CLIENT REQUEST END ---`;

    // Stream NDJSON status + keepalive pings for browser clients to prevent proxy idle timeouts
    let clientAborted = false;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    const writeStreamEvent = (payload: Record<string, unknown>) => {
      if (wantsStream && !res.writableEnded && !clientAborted) {
        res.write(`${JSON.stringify(payload)}\n`);
      }
    };

    res.on('close', () => {
      if (!res.writableEnded) {
        clientAborted = true;
      }
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    });

    if (wantsStream) {
      res.status(200);
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      writeStreamEvent({ type: 'status', message: 'Sending client request to Gemini...' });
      heartbeatTimer = setInterval(() => {
        writeStreamEvent({ type: 'ping' });
      }, 3000);
    }

    try {
      const { text: rawResponseText, modelUsed } = await generateBriefWithFallback(
        ai,
        userPrompt,
        () => clientAborted,
        (message) => writeStreamEvent({ type: 'status', message })
      );

      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }

      if (clientAborted || res.writableEnded) {
        return;
      }

      const jsonStr = extractJsonPayload(rawResponseText);
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(jsonStr) as Record<string, unknown>;
      } catch (parseErr) {
        const internalParseDetail = `Invalid JSON from ${modelUsed}: ${(parseErr as Error).message}`;
        const detail = !isProduction ? internalParseDetail : undefined;
        console.error('[BriefReady] JSON parse failure:', internalParseDetail);
        if (wantsStream) {
          writeStreamEvent({
            type: 'error',
            status: 502,
            code: 'PARSE_ERROR',
            error:
              'Received an unexpected response format from Gemini. Please try generating the brief again.',
            details: detail,
          });
          res.end();
        } else {
          res.status(502).json({
            error:
              'Received an unexpected response format from Gemini. Please try generating the brief again.',
            code: 'PARSE_ERROR',
            details: detail,
          });
        }
        return;
      }

      const brief = buildNormalizedBrief(parsed, exactOriginalText, sourceChannel);

      if (wantsStream) {
        writeStreamEvent({ type: 'result', brief });
        res.end();
      } else {
        res.json({ brief });
      }
    } catch (err) {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }

      if (clientAborted || (err instanceof Error && err.message === 'CLIENT_ABORTED')) {
        if (!res.writableEnded) res.end();
        return;
      }

      const formatted = buildErrorResponse(err);
      console.error('[BriefReady] /api/analyze-brief final failure:', {
        httpStatus: formatted.httpStatus,
        code: formatted.code,
        internalLog: formatted.internalLog,
      });

      if (wantsStream) {
        writeStreamEvent({
          type: 'error',
          status: formatted.httpStatus,
          code: formatted.code,
          error: formatted.error,
          details: formatted.details,
        });
        res.end();
      } else {
        res.status(formatted.httpStatus).json({
          error: formatted.error,
          code: formatted.code,
          details: formatted.details,
        });
      }
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BriefReady server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  process.exit(1);
});
