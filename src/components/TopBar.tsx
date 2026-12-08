import { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Copy,
  Check,
  Download,
  ChevronDown,
  FileCode2,
  FileText,
} from 'lucide-react';
import type { ProjectBrief } from '../types/brief';
import type { WorkspaceView } from './Sidebar';
import { BrandMark } from './BrandMark';

interface TopBarProps {
  activeView: WorkspaceView;
  activeBrief: ProjectBrief | null;
  copiedBrief: boolean;
  onOpenMobileMenu: () => void;
  onCopyBrief: () => void;
  onDownloadBrief: (format: 'md' | 'txt') => void;
}

export function TopBar({
  activeView,
  activeBrief,
  copiedBrief,
  onOpenMobileMenu,
  onCopyBrief,
  onDownloadBrief,
}: TopBarProps) {
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!downloadMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setDownloadMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDownloadMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [downloadMenuOpen]);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-xl border-b border-indigo-100/80 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Contextual Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-indigo-50 transition-colors shrink-0 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="lg:hidden shrink-0">
          <BrandMark />
        </div>

        <nav
          aria-label="Breadcrumb"
          className="hidden lg:flex items-center gap-2 text-sm min-w-0"
        >
          <span className="text-slate-500 whitespace-nowrap shrink-0">Workspace</span>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="text-slate-900 font-semibold truncate max-w-md">
            {activeView === 'brief' && activeBrief
              ? activeBrief.projectTitle
              : 'New Project Request'}
          </span>
        </nav>
      </div>

      {/* Right: Primary Export Actions (only when viewing a brief) */}
      {activeView === 'brief' && activeBrief && (
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCopyBrief}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-white hover:bg-indigo-50/70 hover:text-indigo-700 border border-indigo-200/80 shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            {copiedBrief ? (
              <>
                <Check className="w-4 h-4 text-cyan-600 shrink-0" />
                <span className="text-cyan-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>Copy Brief</span>
              </>
            )}
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setDownloadMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={downloadMenuOpen}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 hover:from-violet-500 hover:via-indigo-500 hover:to-blue-500 shadow-md shadow-indigo-500/25 transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-85 shrink-0" />
            </button>

            {downloadMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-indigo-100 shadow-xl shadow-indigo-950/12 py-1.5 z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onDownloadBrief('md');
                    setDownloadMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-sm text-slate-800 hover:bg-indigo-50/70 transition-colors cursor-pointer"
                >
                  <FileCode2 className="w-4 h-4 text-violet-600 shrink-0" />
                  <div>
                    <div className="font-semibold leading-tight text-slate-900">Markdown (.md)</div>
                    <div className="text-xs text-slate-500">Best for Notion, GitHub, docs</div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onDownloadBrief('txt');
                    setDownloadMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left text-sm text-slate-800 hover:bg-indigo-50/70 transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-cyan-600 shrink-0" />
                  <div>
                    <div className="font-semibold leading-tight text-slate-900">Plain Text (.txt)</div>
                    <div className="text-xs text-slate-500">Best for email and universal sharing</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
