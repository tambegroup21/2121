import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  Plus,
} from 'lucide-react';
import {
  sortExplorerEntries,
  type ExplorerEntry,
  type ExplorerSortDir,
  type ExplorerSortKey,
  type ExplorerTargetTab,
} from '../utils/explorer';

export type ExplorerViewMode = 'details' | 'cards';

interface ExplorerDirectoryProps {
  entries: ExplorerEntry[];
  orgName: string;
  viewMode: ExplorerViewMode;
  onChangeViewMode: (mode: ExplorerViewMode) => void;
  onOpenTarget: (tab: ExplorerTargetTab) => void;
  onNewRecord: () => void;
  onExportJson: () => void;
  canWrite: boolean;
}

export function ExplorerDirectory({
  entries,
  orgName,
  viewMode,
  onChangeViewMode,
  onOpenTarget,
  onNewRecord,
  onExportJson,
  canWrite,
}: ExplorerDirectoryProps) {
  const [selectedId, setSelectedId] = useState<string>(entries[0]?.id ?? '');
  const [sortKey, setSortKey] = useState<ExplorerSortKey>('name');
  const [sortDir, setSortDir] = useState<ExplorerSortDir>('asc');

  const sortedEntries = useMemo(
    () => sortExplorerEntries(entries, sortKey, sortDir),
    [entries, sortKey, sortDir],
  );

  const selectedEntry =
    sortedEntries.find((entry) => entry.id === selectedId) ?? sortedEntries[0] ?? null;

  const handleToggleSort = (nextKey: ExplorerSortKey) => {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDir('asc');
    }
  };

  const handleRowKeyDown = (e: React.KeyboardEvent, idx: number, entry: ExplorerEntry) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onOpenTarget(entry.targetTab);
    } else if (e.key === 'ArrowDown' && idx < sortedEntries.length - 1) {
      e.preventDefault();
      const next = sortedEntries[idx + 1];
      setSelectedId(next.id);
    } else if (e.key === 'ArrowUp' && idx > 0) {
      e.preventDefault();
      const prev = sortedEntries[idx - 1];
      setSelectedId(prev.id);
    }
  };

  const renderEntryIcon = (kind: ExplorerEntry['kind'], className = 'w-4 h-4 shrink-0') => {
    if (kind === 'folder') {
      return (
        <Folder
          className={`${className} fill-amber-400/90 text-amber-500 dark:fill-amber-400/85 dark:text-amber-300`}
          aria-hidden="true"
        />
      );
    }
    if (kind === 'json') {
      return <FileJson className={`${className} text-sky-600 dark:text-sky-400`} aria-hidden="true" />;
    }
    return <FileText className={`${className} text-slate-500 dark:text-slate-400`} aria-hidden="true" />;
  };

  const renderSortIndicator = (key: ExplorerSortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? (
      <ChevronUp className="w-3 h-3 text-slate-500 dark:text-slate-300" aria-hidden="true" />
    ) : (
      <ChevronDown className="w-3 h-3 text-slate-500 dark:text-slate-300" aria-hidden="true" />
    );
  };

  return (
    <section
      aria-label={`${orgName} directory explorer`}
      className="glass-elevated rounded-2xl overflow-hidden flex flex-col"
    >
      {/* OS Explorer Command Strip */}
      <div className="px-3 sm:px-4 py-2.5 border-b border-slate-200/75 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2 bg-white/40 dark:bg-slate-900/35">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!canWrite}
            onClick={onNewRecord}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-45 cursor-pointer os-interactive-btn"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New</span>
          </button>

          <button
            type="button"
            disabled={!selectedEntry}
            onClick={() => selectedEntry && onOpenTarget(selectedEntry.targetTab)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-subtle text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/80 disabled:opacity-45 cursor-pointer os-interactive-btn"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" aria-hidden="true" />
            <span>Open</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-subtle text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800/80 cursor-pointer os-interactive-btn"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Export Bundle</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Explorer layout mode"
          className="inline-flex items-center gap-1 p-0.5 rounded-xl glass-subtle"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'details'}
            onClick={() => onChangeViewMode('details')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] text-[11px] font-medium cursor-pointer os-interactive-btn ${
              viewMode === 'details'
                ? 'bg-white/95 dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Details</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'cards'}
            onClick={() => onChangeViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] text-[11px] font-medium cursor-pointer os-interactive-btn ${
              viewMode === 'cards'
                ? 'bg-white/95 dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cards</span>
          </button>
        </div>
      </div>

      {/* Directory Content View with iOS-Fluid Transition */}
      <div key={viewMode} className="os-view-enter">
      {viewMode === 'details' ? (
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Sortable Column Headers with hairline dividers */}
            <div
              role="row"
              className="grid grid-cols-[minmax(190px,2.2fr)_minmax(150px,1.4fr)_minmax(130px,1.2fr)_minmax(100px,0.9fr)] border-b border-slate-200/75 dark:border-slate-700/60 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white/30 dark:bg-slate-950/25"
            >
              <button
                type="button"
                onClick={() => handleToggleSort('name')}
                className="px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-left border-r border-slate-200/70 dark:border-slate-700/55 hover:bg-white/50 dark:hover:bg-slate-800/40 cursor-pointer"
              >
                <span>Name</span>
                {renderSortIndicator('name')}
              </button>
              <button
                type="button"
                onClick={() => handleToggleSort('modified')}
                className="px-3 py-2 flex items-center justify-between gap-2 text-left border-r border-slate-200/70 dark:border-slate-700/55 hover:bg-white/50 dark:hover:bg-slate-800/40 cursor-pointer"
              >
                <span>Date modified</span>
                {renderSortIndicator('modified')}
              </button>
              <button
                type="button"
                onClick={() => handleToggleSort('type')}
                className="px-3 py-2 flex items-center justify-between gap-2 text-left border-r border-slate-200/70 dark:border-slate-700/55 hover:bg-white/50 dark:hover:bg-slate-800/40 cursor-pointer"
              >
                <span>Type</span>
                {renderSortIndicator('type')}
              </button>
              <button
                type="button"
                onClick={() => handleToggleSort('size')}
                className="px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-right hover:bg-white/50 dark:hover:bg-slate-800/40 cursor-pointer"
              >
                <span className="ml-auto">Size / Value</span>
                {renderSortIndicator('size')}
              </button>
            </div>

            {/* Explorer Directory Rows */}
            <div role="listbox" aria-label="Workspace modules and files" className="p-1.5 space-y-0.5">
              {sortedEntries.map((entry, idx) => {
                const isSelected = selectedEntry?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={0}
                    onClick={() => setSelectedId(entry.id)}
                    onDoubleClick={() => onOpenTarget(entry.targetTab)}
                    onKeyDown={(e) => handleRowKeyDown(e, idx, entry)}
                    className={`group grid grid-cols-[minmax(190px,2.2fr)_minmax(150px,1.4fr)_minmax(130px,1.2fr)_minmax(100px,0.9fr)] items-center rounded-lg text-xs cursor-pointer transition-all duration-150 ease-[var(--ease-os-settle)] active:scale-[0.996] focus:outline-none ${
                      isSelected
                        ? 'bg-sky-500/14 dark:bg-white/[0.09] ring-1 ring-inset ring-sky-500/70 dark:ring-sky-300/60 text-slate-950 dark:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                        : 'text-slate-800 dark:text-slate-200 hover:bg-slate-900/[0.045] dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 min-w-0">
                      <span className="flex items-center gap-2.5 min-w-0">
                        {renderEntryIcon(entry.kind)}
                        <span className="truncate font-medium">{entry.name}</span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Open ${entry.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenTarget(entry.targetTab);
                        }}
                        className="opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity duration-150 p-1 rounded-md text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-sky-300 cursor-pointer shrink-0"
                      >
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="px-3 py-1.5 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums truncate">
                      {entry.modifiedAt}
                    </div>

                    <div className="px-3 py-1.5 text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {entry.typeLabel}
                    </div>

                    <div className="px-3 sm:px-4 py-1.5 text-[11px] text-slate-700 dark:text-slate-300 font-mono tabular-nums text-right truncate">
                      {entry.sizeLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Grid Cards View */
        <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {sortedEntries.map((entry) => {
            const isSelected = selectedEntry?.id === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelectedId(entry.id)}
                onDoubleClick={() => onOpenTarget(entry.targetTab)}
                className={`text-left rounded-xl p-3.5 glass-subtle os-interactive-card cursor-pointer space-y-2 ${
                  isSelected
                    ? 'ring-1 ring-sky-500/75 dark:ring-slate-300/65 bg-sky-500/10 dark:bg-white/[0.08]'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderEntryIcon(entry.kind, 'w-5 h-5 shrink-0')}
                    <span className="font-semibold text-xs text-slate-950 dark:text-white truncate">
                      {entry.name}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                    {entry.sizeLabel}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                  {entry.summary}
                </p>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-1">
                  <span>{entry.typeLabel}</span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenTarget(entry.targetTab);
                    }}
                    className="text-blue-700 dark:text-sky-300 font-semibold hover:underline"
                  >
                    Open →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
      </div>

      {/* OS Explorer Status Footer */}
      <div className="px-3 sm:px-4 py-2 border-t border-slate-200/75 dark:border-slate-700/60 bg-white/35 dark:bg-slate-950/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-mono tabular-nums">{sortedEntries.length} items</span>
          {selectedEntry && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-800 dark:text-slate-200 font-medium truncate">
                1 selected ({selectedEntry.name})
              </span>
              <span className="hidden md:inline text-slate-500 dark:text-slate-400 truncate">
                — {selectedEntry.summary}
              </span>
            </>
          )}
        </div>
        <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400">
          Double-click or press Enter to open
        </span>
      </div>
    </section>
  );
}
