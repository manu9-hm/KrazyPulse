import { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, X } from 'lucide-react';
import type { BugPriority, BugSeverity, BugStatus, Defect, TestModule } from '../types/qa';
import { downloadDefectsCsv, downloadDefectsJson } from '../utils/exportReport';

interface DefectTrackerProps {
  defects: Defect[];
  onCreateDefect: (input: {
    title: string;
    severity: BugSeverity;
    priority: BugPriority;
    module: TestModule;
    stepsToReproduce: string;
    expectedResult: string;
    actualResult: string;
    reportedBy: string;
  }) => Promise<Defect | null>;
  onUpdateDefect: (
    id: string,
    patch: Partial<Pick<Defect, 'status' | 'severity' | 'priority' | 'title'>>,
  ) => Promise<void>;
  onDeleteDefect: (id: string) => Promise<void>;
}

const SEVERITIES: BugSeverity[] = ['Critical', 'Major', 'Minor', 'Trivial'];
const PRIORITIES: BugPriority[] = ['P1', 'P2', 'P3', 'P4'];
const STATUSES: BugStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];
const MODULES: TestModule[] = [
  'User Registration',
  'Form Validation',
  'Order & Checkout Rules',
  'Record Lookup',
];

function severityTextClass(sev: BugSeverity): string {
  switch (sev) {
    case 'Critical':
      return 'text-rose-700 font-semibold';
    case 'Major':
      return 'text-amber-700 font-semibold';
    case 'Minor':
      return 'text-slate-700 font-medium';
    case 'Trivial':
      return 'text-slate-500';
  }
}

export function DefectTracker({
  defects,
  onCreateDefect,
  onUpdateDefect,
  onDeleteDefect,
}: DefectTrackerProps) {
  const [severityFilter, setSeverityFilter] = useState<BugSeverity | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<BugStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newSeverity, setNewSeverity] = useState<BugSeverity>('Major');
  const [newPriority, setNewPriority] = useState<BugPriority>('P2');
  const [newModule, setNewModule] = useState<TestModule>('Form Validation');
  const [newSteps, setNewSteps] = useState('');
  const [newExpected, setNewExpected] = useState('');
  const [newActual, setNewActual] = useState('');
  const [newReporter, setNewReporter] = useState('QA Engineer');
  const [createError, setCreateError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return defects.filter((d) => {
      if (severityFilter !== 'All' && d.severity !== severityFilter) return false;
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;
      if (
        q &&
        !d.id.toLowerCase().includes(q) &&
        !d.title.toLowerCase().includes(q) &&
        !d.module.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [defects, severityFilter, statusFilter, searchQuery]);

  const selectedDefect = useMemo(
    () => defects.find((d) => d.id === selectedId) ?? null,
    [defects, selectedId],
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!newTitle.trim() || !newSteps.trim() || !newExpected.trim() || !newActual.trim()) {
      setCreateError('All required fields (Title, Steps, Expected, Actual) must be filled.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await onCreateDefect({
        title: newTitle,
        severity: newSeverity,
        priority: newPriority,
        module: newModule,
        stepsToReproduce: newSteps,
        expectedResult: newExpected,
        actualResult: newActual,
        reportedBy: newReporter,
      });
      if (created) {
        setShowCreateModal(false);
        setNewTitle('');
        setNewSteps('');
        setNewExpected('');
        setNewActual('');
        setSelectedId(created.id);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Defect & Bug Tracker Board
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track reproducibility, severity, priority, and lifecycle transitions across QA modules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => downloadDefectsCsv(filtered)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => downloadDefectsJson(filtered)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            data-testid="btn-open-new-bug"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Log New Defect
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by Severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as BugSeverity | 'All')}
            className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
          >
            <option value="All">All Severities</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as BugStatus | 'All')}
            className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bug ID, title, module..."
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
          />
        </div>
      </div>

      {/* Defect Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No defects match the active filters.</p>
            <button
              type="button"
              onClick={() => {
                setSeverityFilter('All');
                setStatusFilter('All');
                setSearchQuery('');
              }}
              className="mt-3 px-4 py-2 text-xs font-medium text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 cursor-pointer"
            >
              Reset Defect Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Bug ID</th>
                  <th className="py-2.5 px-4">Title & Module</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((bug) => (
                  <tr
                    key={bug.id}
                    data-testid={`bug-row-${bug.id}`}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                      {bug.id}
                    </td>
                    <td className="py-3 px-4 min-w-[260px]">
                      <button
                        type="button"
                        onClick={() => setSelectedId(bug.id)}
                        className="text-left font-medium text-slate-900 hover:text-blue-600 cursor-pointer"
                      >
                        {bug.title}
                      </button>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {bug.module} <span aria-hidden="true">·</span> Reported by {bug.reportedBy}
                      </div>
                    </td>
                    <td className={`py-3 px-3 text-xs whitespace-nowrap ${severityTextClass(bug.severity)}`}>
                      {bug.severity}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {bug.priority}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <select
                        aria-label={`Status for ${bug.id}`}
                        value={bug.status}
                        onChange={(e) =>
                          onUpdateDefect(bug.id, { status: e.target.value as BugStatus })
                        }
                        className="h-8 px-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedId(bug.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Defect Detail Drawer */}
      {selectedDefect && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/30"
          role="dialog"
          aria-modal="true"
          aria-label={`Defect ${selectedDefect.id}`}
        >
          <div className="w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {selectedDefect.id} · {selectedDefect.module}
                </div>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                  {selectedDefect.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close defect drawer"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-200">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
                  <select
                    value={selectedDefect.status}
                    onChange={(e) =>
                      onUpdateDefect(selectedDefect.id, { status: e.target.value as BugStatus })
                    }
                    className="w-full h-9 px-2.5 text-xs font-medium border border-slate-300 rounded-md bg-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Severity</label>
                  <select
                    value={selectedDefect.severity}
                    onChange={(e) =>
                      onUpdateDefect(selectedDefect.id, { severity: e.target.value as BugSeverity })
                    }
                    className="w-full h-9 px-2.5 text-xs font-medium border border-slate-300 rounded-md bg-white"
                  >
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Priority</label>
                  <select
                    value={selectedDefect.priority}
                    onChange={(e) =>
                      onUpdateDefect(selectedDefect.id, { priority: e.target.value as BugPriority })
                    }
                    className="w-full h-9 px-2.5 text-xs font-mono font-medium border border-slate-300 rounded-md bg-white"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-700">Steps to Reproduce</h3>
                <pre className="mt-1.5 whitespace-pre-wrap text-sm font-sans text-slate-700 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  {selectedDefect.stepsToReproduce}
                </pre>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-700">Expected Result</h3>
                <p className="mt-1 text-sm text-slate-700">{selectedDefect.expectedResult}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-700">Actual Result</h3>
                <p className="mt-1 text-sm text-rose-800 bg-rose-50/70 p-3 rounded-lg border border-rose-200">
                  {selectedDefect.actualResult}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200 text-xs text-slate-500 space-y-1">
                <div>Reported by: {selectedDefect.reportedBy}</div>
                <div className="font-mono">
                  Created: {new Date(selectedDefect.createdAt).toLocaleString()}
                </div>
                <div className="font-mono">
                  Updated: {new Date(selectedDefect.updatedAt).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={async () => {
                  const id = selectedDefect.id;
                  setSelectedId(null);
                  await onDeleteDefect(id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Defect
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Defect Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-label="Log New Defect"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg overflow-hidden shadow-lg">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Log New QA Defect</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {createError && (
                <div className="p-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                  {createError}
                </div>
              )}

              <div>
                <label htmlFor="bug-title" className="block text-xs font-medium text-slate-700">
                  Defect Title
                </label>
                <input
                  id="bug-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Concise summary of unexpected behavior"
                  className="mt-1 w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="bug-severity" className="block text-xs font-medium text-slate-700">
                    Severity
                  </label>
                  <select
                    id="bug-severity"
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value as BugSeverity)}
                    className="mt-1 w-full h-10 px-2.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bug-priority" className="block text-xs font-medium text-slate-700">
                    Priority
                  </label>
                  <select
                    id="bug-priority"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as BugPriority)}
                    className="mt-1 w-full h-10 px-2.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bug-module" className="block text-xs font-medium text-slate-700">
                    Module
                  </label>
                  <select
                    id="bug-module"
                    value={newModule}
                    onChange={(e) => setNewModule(e.target.value as TestModule)}
                    className="mt-1 w-full h-10 px-2.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {MODULES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="bug-steps" className="block text-xs font-medium text-slate-700">
                  Steps to Reproduce
                </label>
                <textarea
                  id="bug-steps"
                  rows={3}
                  value={newSteps}
                  onChange={(e) => setNewSteps(e.target.value)}
                  placeholder="1. Navigate to...&#10;2. Submit input..."
                  className="mt-1 w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bug-expected" className="block text-xs font-medium text-slate-700">
                    Expected Result
                  </label>
                  <textarea
                    id="bug-expected"
                    rows={2}
                    value={newExpected}
                    onChange={(e) => setNewExpected(e.target.value)}
                    placeholder="Expected HTTP status / UI state"
                    className="mt-1 w-full p-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="bug-actual" className="block text-xs font-medium text-slate-700">
                    Actual Result
                  </label>
                  <textarea
                    id="bug-actual"
                    rows={2}
                    value={newActual}
                    onChange={(e) => setNewActual(e.target.value)}
                    placeholder="Observed failure"
                    className="mt-1 w-full p-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bug-reporter" className="block text-xs font-medium text-slate-700">
                  Reported By
                </label>
                <input
                  id="bug-reporter"
                  type="text"
                  value={newReporter}
                  onChange={(e) => setNewReporter(e.target.value)}
                  className="mt-1 w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="btn-submit-bug"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Logging...' : 'Create Defect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
