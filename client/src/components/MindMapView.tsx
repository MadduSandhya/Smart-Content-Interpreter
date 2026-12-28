import { Component, useMemo, useState, type ReactNode } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ListTree,
  Network,
} from 'lucide-react';
import type { MindMapNode } from '../types/content';

interface MindMapViewProps {
  root: MindMapNode;
}

class MindMapErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function collectBranchIds(node: MindMapNode): string[] {
  const ids: string[] = [];
  if (node.children && node.children.length > 0) {
    ids.push(node.id);
    for (const child of node.children) {
      ids.push(...collectBranchIds(child));
    }
  }
  return ids;
}

function TextOutlineFallback({ root }: { root: MindMapNode }) {
  const renderList = (node: MindMapNode, depth: number) => (
    <li key={node.id} className={depth === 0 ? 'space-y-2' : 'mt-2'}>
      <div className="flex items-start gap-2">
        <span
          className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${
            depth === 0 ? 'bg-accent' : depth === 1 ? 'bg-ink-secondary' : 'bg-ink-muted'
          }`}
        />
        <div>
          <span
            className={
              depth === 0
                ? 'font-semibold text-ink'
                : depth === 1
                  ? 'text-sm font-semibold text-ink'
                  : 'text-sm font-medium text-ink-secondary'
            }
          >
            {node.label}
          </span>
          {node.description && (
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
              {node.description}
            </p>
          )}
        </div>
      </div>
      {node.children && node.children.length > 0 && (
        <ul className="ml-5 border-l border-border-subtle pl-4">
          {node.children.map((child) => renderList(child, depth + 1))}
        </ul>
      )}
    </li>
  );

  return (
    <ul className="rounded-xl border border-border-subtle bg-canvas p-5">
      {renderList(root, 0)}
    </ul>
  );
}

const BRANCH_DOT_COLORS = [
  'bg-teal-600 dark:bg-teal-400',
  'bg-sky-600 dark:bg-sky-400',
  'bg-amber-600 dark:bg-amber-400',
  'bg-emerald-600 dark:bg-emerald-400',
  'bg-rose-600 dark:bg-rose-400',
  'bg-slate-600 dark:bg-slate-400',
];

function InteractiveMindMap({ root }: { root: MindMapNode }) {
  const allBranchIds = useMemo(() => collectBranchIds(root), [root]);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(allBranchIds));

  const toggleNode = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpanded(new Set(allBranchIds));
  const collapseAll = () => setExpanded(new Set([root.id]));

  const branches = root.children || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={expandAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <ChevronsUpDown className="h-3.5 w-3.5" />
          Expand all
        </button>
        <button
          type="button"
          onClick={collapseAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <ChevronsDownUp className="h-3.5 w-3.5" />
          Collapse branches
        </button>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="min-w-[300px] space-y-4">
          {/* Central topic node */}
          <div className="rounded-2xl bg-accent px-5 py-4 text-white shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
              Central Concept
            </p>
            <h4 className="mt-1 text-base font-bold leading-snug sm:text-lg">
              {root.label}
            </h4>
            {root.description && (
              <p className="mt-1 text-xs leading-relaxed text-white/85">
                {root.description}
              </p>
            )}
          </div>

          {/* Major branches */}
          <div className="mindmap-children ml-4 space-y-3 pl-5 sm:ml-6 sm:pl-7">
            {branches.map((branch, branchIdx) => {
              const hasChildren = Boolean(branch.children && branch.children.length > 0);
              const isOpen = expanded.has(branch.id);
              const dotColor = BRANCH_DOT_COLORS[branchIdx % BRANCH_DOT_COLORS.length];

              return (
                <div key={branch.id} className="mindmap-child-row">
                  <div className="rounded-xl border border-border-subtle bg-surface transition-colors hover:border-border-strong">
                    <button
                      type="button"
                      onClick={() => hasChildren && toggleNode(branch.id)}
                      className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left ${
                        hasChildren ? 'cursor-pointer' : 'cursor-default'
                      }`}
                      aria-expanded={hasChildren ? isOpen : undefined}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dotColor}`}
                        />
                        <div>
                          <span className="text-sm font-semibold text-ink">
                            {branch.label}
                          </span>
                          {branch.description && (
                            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                              {branch.description}
                            </p>
                          )}
                        </div>
                      </div>
                      {hasChildren && (
                        <span className="mt-0.5 flex shrink-0 items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                          {branch.children!.length}
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                      )}
                    </button>

                    {hasChildren && isOpen && (
                      <div className="border-t border-border-subtle bg-canvas/70 px-4 py-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          {branch.children!.map((leaf) => (
                            <div
                              key={leaf.id}
                              className="rounded-lg border border-border-subtle bg-surface px-3 py-2.5"
                            >
                              <p className="text-xs font-semibold text-ink">
                                {leaf.label}
                              </p>
                              {leaf.description && (
                                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                                  {leaf.description}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MindMapView({ root }: MindMapViewProps) {
  const [viewMode, setViewMode] = useState<'visual' | 'outline'>('visual');

  if (!root || !root.label) {
    return (
      <p className="text-sm text-ink-muted">
        No concept map could be generated for this content.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">
          Click any branch to expand or collapse related subtopics.
        </p>
        <div
          className="inline-flex rounded-lg border border-border-subtle bg-canvas p-0.5"
          role="group"
          aria-label="Mind map view mode"
        >
          <button
            type="button"
            onClick={() => setViewMode('visual')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              viewMode === 'visual'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            Interactive
          </button>
          <button
            type="button"
            onClick={() => setViewMode('outline')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              viewMode === 'outline'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <ListTree className="h-3.5 w-3.5" />
            Text outline
          </button>
        </div>
      </div>

      {viewMode === 'outline' ? (
        <TextOutlineFallback root={root} />
      ) : (
        <MindMapErrorBoundary fallback={<TextOutlineFallback root={root} />}>
          <InteractiveMindMap root={root} />
        </MindMapErrorBoundary>
      )}
    </div>
  );
}
