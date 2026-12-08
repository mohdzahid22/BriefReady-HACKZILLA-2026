import type { ProjectBrief } from '../types/brief';

export function formatBriefAsMarkdown(brief: ProjectBrief): string {
  const completedCount = brief.deliverables.filter((d) => d.completed).length;
  const totalDeliverables = brief.deliverables.length;

  const lines: string[] = [
    `# ${brief.projectTitle}`,
    '',
    `> Generated with BriefReady · Source: ${brief.sourceChannel} · Updated: ${new Date(brief.updatedAt).toLocaleDateString()}`,
    '',
    '## Executive Summary',
    brief.executiveSummary,
    '',
    '## Project Overview',
    `- **Client / Sender:** ${brief.metadata.clientOrSender}`,
    `- **Timeline:** ${brief.metadata.timeline}`,
    `- **Budget:** ${brief.metadata.budget}`,
    `- **Target Platform:** ${brief.metadata.targetPlatform}`,
    '',
    `## 1. Confirmed Requirements (${brief.confirmedRequirements.length})`,
    '_Explicitly stated in the original client request._',
    '',
  ];

  if (brief.confirmedRequirements.length === 0) {
    lines.push('- No explicit requirements confirmed yet.');
  } else {
    brief.confirmedRequirements.forEach((req, idx) => {
      const quotePart = req.sourceQuote ? ` _(Ref: "${req.sourceQuote}")_` : '';
      lines.push(`${idx + 1}. **[${req.category}]** ${req.text}${quotePart}`);
    });
  }

  lines.push(
    '',
    `## 2. Unclear or Missing Details (${brief.unclearDetails.length})`,
    '_Ambiguous statements, missing constraints, or inferred assumptions requiring confirmation._',
    ''
  );

  if (brief.unclearDetails.length === 0) {
    lines.push('- No open ambiguities or missing details recorded.');
  } else {
    brief.unclearDetails.forEach((item, idx) => {
      const reasonPart = item.reason ? ` — ${item.reason}` : '';
      lines.push(`${idx + 1}. **[${item.detailType}]** ${item.text}${reasonPart}`);
    });
  }

  lines.push(
    '',
    `## 3. Deliverables Checklist (${completedCount}/${totalDeliverables} completed)`,
    ''
  );

  if (brief.deliverables.length === 0) {
    lines.push('- No deliverables listed.');
  } else {
    brief.deliverables.forEach((item) => {
      const check = item.completed ? 'x' : ' ';
      const origin = item.isInferred ? ' _(Inferred — confirm with client)_' : ' _(Explicitly requested)_';
      const note = item.notes ? ` — ${item.notes}` : '';
      lines.push(`- [${check}] **${item.title}**${origin}${note}`);
    });
  }

  lines.push(
    '',
    `## 4. Questions for the Client (${brief.clientQuestions.length})`,
    ''
  );

  if (brief.clientQuestions.length === 0) {
    lines.push('- No follow-up questions listed.');
  } else {
    brief.clientQuestions.forEach((q, idx) => {
      const rationale = q.whyItMatters ? `\n   _Why this matters: ${q.whyItMatters}_` : '';
      lines.push(`${idx + 1}. **[${q.topic}]** ${q.question}${rationale}`);
    });
  }

  lines.push(
    '',
    '## 5. Original Client Request',
    '',
    '```text',
    brief.originalRequest,
    '```',
    ''
  );

  return lines.join('\n');
}

export function formatBriefAsPlainText(brief: ProjectBrief): string {
  const completedCount = brief.deliverables.filter((d) => d.completed).length;
  const totalDeliverables = brief.deliverables.length;
  const divider = '------------------------------------------------------------';

  const lines: string[] = [
    brief.projectTitle.toUpperCase(),
    divider,
    `Source: ${brief.sourceChannel} | Updated: ${new Date(brief.updatedAt).toLocaleDateString()}`,
    '',
    'EXECUTIVE SUMMARY',
    brief.executiveSummary,
    '',
    'PROJECT OVERVIEW',
    `  Client / Sender: ${brief.metadata.clientOrSender}`,
    `  Timeline:        ${brief.metadata.timeline}`,
    `  Budget:          ${brief.metadata.budget}`,
    `  Target Platform: ${brief.metadata.targetPlatform}`,
    '',
    `1. CONFIRMED REQUIREMENTS (${brief.confirmedRequirements.length})`,
    '(Explicitly stated in the original client request)',
    '',
  ];

  if (brief.confirmedRequirements.length === 0) {
    lines.push('  None recorded.');
  } else {
    brief.confirmedRequirements.forEach((req, idx) => {
      lines.push(`  ${idx + 1}. [${req.category}] ${req.text}`);
      if (req.sourceQuote) {
        lines.push(`     Source: "${req.sourceQuote}"`);
      }
    });
  }

  lines.push(
    '',
    `2. UNCLEAR OR MISSING DETAILS (${brief.unclearDetails.length})`,
    '(Ambiguous, missing, or inferred items requiring confirmation)',
    ''
  );

  if (brief.unclearDetails.length === 0) {
    lines.push('  None recorded.');
  } else {
    brief.unclearDetails.forEach((item, idx) => {
      lines.push(`  ${idx + 1}. [${item.detailType}] ${item.text}`);
      if (item.reason) {
        lines.push(`     Note: ${item.reason}`);
      }
    });
  }

  lines.push(
    '',
    `3. DELIVERABLES CHECKLIST (${completedCount}/${totalDeliverables} completed)`,
    ''
  );

  if (brief.deliverables.length === 0) {
    lines.push('  None recorded.');
  } else {
    brief.deliverables.forEach((item) => {
      const box = item.completed ? '[x]' : '[ ]';
      const label = item.isInferred ? '(Inferred — confirm with client)' : '(Explicitly requested)';
      lines.push(`  ${box} ${item.title} ${label}`);
      if (item.notes) {
        lines.push(`      ${item.notes}`);
      }
    });
  }

  lines.push('', `4. QUESTIONS FOR THE CLIENT (${brief.clientQuestions.length})`, '');

  if (brief.clientQuestions.length === 0) {
    lines.push('  None recorded.');
  } else {
    brief.clientQuestions.forEach((q, idx) => {
      lines.push(`  ${idx + 1}. [${q.topic}] ${q.question}`);
      if (q.whyItMatters) {
        lines.push(`     Why this matters: ${q.whyItMatters}`);
      }
    });
  }

  lines.push('', '5. ORIGINAL CLIENT REQUEST', divider, brief.originalRequest, '');

  return lines.join('\n');
}

export function formatClientQuestionsEmail(brief: ProjectBrief): string {
  const greeting =
    brief.metadata.clientOrSender &&
    !brief.metadata.clientOrSender.toLowerCase().includes('not specified')
      ? `Hi ${brief.metadata.clientOrSender.split(',')[0].split('(')[0].trim()},`
      : 'Hi there,';

  const lines = [
    greeting,
    '',
    `Thanks for sharing the details for "${brief.projectTitle}". Before I put together a final plan and estimate, could you clarify a few quick points?`,
    '',
    ...brief.clientQuestions.map((q, idx) => `${idx + 1}. ${q.question}`),
    '',
    'Once we have these confirmed, I can lock in the deliverables and timeline right away.',
    '',
    'Best regards,',
  ];

  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'project-brief';
}

export function downloadBriefFile(brief: ProjectBrief, format: 'md' | 'txt'): void {
  const content = format === 'md' ? formatBriefAsMarkdown(brief) : formatBriefAsPlainText(brief);
  const mime = format === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8';
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `briefready-${slugifyFilename(brief.projectTitle)}.${format}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
