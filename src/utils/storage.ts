import type { ProjectBrief } from '../types/brief';

const STORAGE_KEY = 'briefready_saved_briefs_v1';
const MAX_SAVED_BRIEFS = 25;

export function loadSavedBriefs(): ProjectBrief[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ProjectBrief =>
        Boolean(item && typeof item.id === 'string' && typeof item.projectTitle === 'string')
    );
  } catch {
    return [];
  }
}

export function saveBriefsList(briefs: ProjectBrief[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(briefs.slice(0, MAX_SAVED_BRIEFS)));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function createLocalId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
