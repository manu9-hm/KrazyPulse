import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CircleDashed,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import type { TestCase, TestModule, TestStatus, TestType } from '../types/qa';

interface TestCaseRunnerProps {
  testCases: TestCase[];
  moduleFilter: TestModule | 'All';
  onModuleFilterChange: (mod: TestModule | 'All') => void;
  onRunSingle: (id: string) => Promise<void>;
  onRunBatch: (ids: string[]) => Promise<void>;
  onUpdateTestCase: (
    id: string,
    patch: { status?: TestStatus; notes?: string },
  ) => Promise<void>;
  onResetSuite: () => Promise<void>;
}

const MODULES: Array<TestModule | 'All'> = [
  'All',
  'User Registration',
  'Form Validation',
  'Order & Checkout Rules',
  'Record Lookup',
];

const TYPES: Array<TestType | 'All'> = ['All', 'Functional', 'Boundary', 'Negative'];
const STATUSES: TestStatus[] = ['Passed', 'Failed', 'Blocked', 'Untested'];

function renderStatusLabel(status: TestStatus) {
  switch (status) {
    case 'Passed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Passed
        </span>
      );
    case 'Failed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          Failed
        </span>
      );
    case 'Blocked':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          Blocked
        </span>
      );
    case 'Untested':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <CircleDashed className="w-3.5 h-3.5 shrink-0" />
          Untested
        </span>
      );
  }
}

export function TestCaseRunner({
  testCases,
  moduleFilter,
  onModuleFilterChange,
  onRunSingle,
  onRunBatch,
  onUpdateTestCase,
  onResetSuite,
}: TestCaseRunnerProps) {
  const [typeFilter, setTypeFilter] = useState<TestType | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [runningIds, setRunningIds] = useState<Record<string, boolean>>({});
  const [batchRunning, setBatchRunning] = useState(false);
  const [notesDraft, setNotesDraft] = useState<string>('');
  const [savingNotes, setSavingNotes] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return testCases.filter((tc) => {
      if (moduleFilter !== 'All' && tc.module !== moduleFilter) return false;
      if (typeFilter !== 'All' && tc.type !== typeFilter) return false;
      if (
        q &&
        !tc.id.toLowerCase().includes(q) &&
        !tc.title.toLowerCase().includes(q) &&
        !tc.endpointTarget.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [testCases, moduleFilter, typeFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const passed = filtered.filter((t) => t.status === 'Passed').length;
    const failed = filtered.filter((t) => t.status === 'Failed').length;
    const blocked = filtered.filter((t) => t.status === 'Blocked').length;
    const untested = filtered.filter((t) => t.status === 'Untested').length;
    const executed = total - untested;
    const passRate = executed > 0 ? Math.round((passed / executed) * 1000) / 10 : 0;
    const completion = total > 0 ? Math.round((executed / total) * 1000) / 10 : 0;
    return { total, passed, failed, blocked, untested, executed, passRate, completion };
  }, [filtered]);

  const selectedCase = useMemo(
    () => testCases.find((t) => t.id === selectedId) ?? null,
    [testCases, selectedId],
  );

  const openDetails = (tc: TestCase) => {
    setSelectedId(tc.id);
    setNotesDraft(tc.notes);
  };

  const handleRunSingle = async (id: string) => {
    setRunningIds((prev) => ({ ...prev, [id]: true }));
    try {
      await onRunSingle(id);
    } finally {
      setRunningIds((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleRunBatch = async () => {
    if (filtered.length === 0) return;
    setBatchRunning(true);
    try {
      await onRunBatch(filtered.map((t) => t.id));
    } finally {
      setBatchRunning(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedCase) return;
    setSavingNotes(true);
    try {
      await onUpdateTestCase(selectedCase.id, { notes: notesDraft });
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Interactive Test Case Runner
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Execute functional, boundary-value, and negative test cases against live endpoints or update manual STLC status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetSuite}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Suite
          </button>
          <button
            type="button"
            onClick={handleRunBatch}
            disabled={batchRunning || filtered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            {batchRunning ? 'Running Batch...' : `Run Filtered (${filtered.length})`}
          </button>
        </div>
      </div>

      {/* Filters & Live Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Module Select & Type Segmented Control */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="sr-only" htmlFor="module-filter">
              Filter by Module
            </label>
            <select
              id="module-filter"
              value={moduleFilter}
              onChange={(e) => onModuleFilterChange(e.target.value as TestModule | 'All')}
              className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            >
              {MODULES.map((m) => (
                <option key={m} value={m}>
                  {m === 'All' ? 'All Modules' : m}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    typeFilter === t
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Search */}
          <div className="relative w-full xl:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search test ID, title, endpoint..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* Live Progress Strip */}
        <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600">
            <span>
              <strong className="text-slate-900">{stats.completion}%</strong> complete ({stats.executed}/{stats.total})
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              Pass rate: <strong className="text-emerald-700">{stats.passRate}%</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-emerald-700">{stats.passed} Passed</span>
            <span className="text-rose-700">{stats.failed} Failed</span>
            <span className="text-amber-700">{stats.blocked} Blocked</span>
            <span className="text-slate-500">{stats.untested} Untested</span>
          </div>
          <div className="w-full sm:w-56 h-2 bg-slate-100 rounded-full overflow-hidden flex">
            {stats.total > 0 && (
              <>
                <div
                  className="bg-emerald-600 h-full transition-all"
                  style={{ width: `${(stats.passed / stats.total) * 100}%` }}
                />
                <div
                  className="bg-rose-600 h-full transition-all"
                  style={{ width: `${(stats.failed / stats.total) * 100}%` }}
                />
                <div
                  className="bg-amber-500 h-full transition-all"
                  style={{ width: `${(stats.blocked / stats.total) * 100}%` }}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Test Cases Data Grid */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No test cases match the active filters.</p>
            <p className="mt-1 text-xs text-slate-500">
              Clear your search query or select All Modules to view the full suite.
            </p>
            <button
              type="button"
              onClick={() => {
                onModuleFilterChange('All');
                setTypeFilter('All');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-medium text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Test Case & Module</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Duration</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((tc) => {
                  const isRunning = Boolean(runningIds[tc.id]);
                  return (
                    <tr
                      key={tc.id}
                      data-testid={`test-row-${tc.id}`}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                        {tc.id}
                      </td>
                      <td className="py-3 px-4 min-w-[260px]">
                        <button
                          type="button"
                          onClick={() => openDetails(tc)}
                          className="text-left font-medium text-slate-900 hover:text-blue-600 transition-colors cursor-pointer"
                        >
                          {tc.title}
                        </button>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {tc.module} <span aria-hidden="true">·</span>{' '}
                          <span className="font-mono">{tc.endpointTarget}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                        {tc.type}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {tc.priority}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Status for ${tc.id}`}
                          value={tc.status}
                          onChange={(e) =>
                            onUpdateTestCase(tc.id, { status: e.target.value as TestStatus })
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
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {tc.executionDurationMs !== null ? `${tc.executionDurationMs} ms` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRunSingle(tc.id)}
                            disabled={isRunning}
                            className="px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isRunning ? 'Running...' : 'Execute'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDetails(tc)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Test Case Detail Drawer */}
      {selectedCase && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/30"
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${selectedCase.id}`}
        >
          <div className="w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {selectedCase.id} · {selectedCase.module} · {selectedCase.type}
                </div>
                <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                  {selectedCase.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close test case details"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Status Selector & Live Execute */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1.5">Current Status</div>
                  {renderStatusLabel(selectedCase.status)}
                </div>
                <div className="flex items-center gap-2">
                  {STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateTestCase(selectedCase.id, { status: st })}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        selectedCase.status === st
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-700">Preconditions</h3>
                <p className="mt-1 text-sm text-slate-600">{selectedCase.preconditions}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-700">Test Procedure</h3>
                <ol className="mt-1.5 space-y-1.5 list-decimal list-inside text-sm text-slate-700">
                  {selectedCase.steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="grid grid-cols-1 gap-4 pt-2 border-t border-slate-200">
                <div>
                  <h3 className="text-xs font-semibold text-slate-700">Expected Result</h3>
                  <p className="mt-1 text-sm text-slate-700">{selectedCase.expectedResult}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-700">Observed / Actual Result</h3>
                  <p className="mt-1 text-sm font-mono text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {selectedCase.actualResult}
                  </p>
                </div>
              </div>

              {selectedCase.samplePayload && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-700">
                    Automated Target ({selectedCase.endpointTarget} · Expects HTTP{' '}
                    {selectedCase.expectedHttpStatus})
                  </h3>
                  <pre className="mt-1.5 text-xs font-mono bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto">
                    {JSON.stringify(selectedCase.samplePayload, null, 2)}
                  </pre>
                </div>
              )}

              <div>
                <label
                  htmlFor="test-case-notes"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Execution Notes
                </label>
                <textarea
                  id="test-case-notes"
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Add QA environment observations, linked bug IDs, or verification comments..."
                  className="mt-1.5 w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-mono">
                    {selectedCase.lastExecutedAt
                      ? `Last run: ${new Date(selectedCase.lastExecutedAt).toLocaleString()}`
                      : 'Not yet executed'}
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                  >
                    {savingNotes ? 'Saving...' : 'Save Notes'}
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleRunSingle(selectedCase.id)}
                disabled={Boolean(runningIds[selectedCase.id])}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Execute Automated Check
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
    </div>
  );
}
