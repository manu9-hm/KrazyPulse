import { useCallback, useEffect, useState } from 'react';
import {
  Bug,
  Download,
  FlaskConical,
  LayoutDashboard,
  ListChecks,
  Menu,
  TerminalSquare,
  X,
} from 'lucide-react';
import { ApiInspector } from './components/ApiInspector';
import { BoundarySandbox } from './components/BoundarySandbox';
import { DefectTracker } from './components/DefectTracker';
import { OverviewDashboard } from './components/OverviewDashboard';
import { TestCaseRunner } from './components/TestCaseRunner';
import type {
  BugPriority,
  BugSeverity,
  Defect,
  QaMetricsSummary,
  TestCase,
  TestModule,
  TestRecord,
  TestStatus,
} from './types/qa';
import { downloadJsonReport, downloadMarkdownReport } from './utils/exportReport';

type WorkbenchTab = 'overview' | 'runner' | 'sandbox' | 'api' | 'defects';

const NAV_ITEMS: Array<{ id: WorkbenchTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'runner', label: 'Test Runner', icon: ListChecks },
  { id: 'sandbox', label: 'Boundary Sandbox', icon: FlaskConical },
  { id: 'api', label: 'API Inspector', icon: TerminalSquare },
  { id: 'defects', label: 'Defect Tracker', icon: Bug },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [runnerModuleFilter, setRunnerModuleFilter] = useState<TestModule | 'All'>('All');

  const [metrics, setMetrics] = useState<QaMetricsSummary | null>(null);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [records, setRecords] = useState<TestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningBatch, setRunningBatch] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3200);
  }, []);

  const fetchAllData = useCallback(async () => {
    try {
      const [metricsRes, casesRes, defectsRes, recordsRes] = await Promise.all([
        fetch('/api/metrics'),
        fetch('/api/test-cases'),
        fetch('/api/defects'),
        fetch('/api/records'),
      ]);
      const [metricsJson, casesJson, defectsJson, recordsJson] = await Promise.all([
        metricsRes.json(),
        casesRes.json(),
        defectsRes.json(),
        recordsRes.json(),
      ]);
      setMetrics(metricsJson);
      setTestCases(casesJson.testCases ?? []);
      setDefects(defectsJson.defects ?? []);
      setRecords(recordsJson.records ?? []);
    } catch (err) {
      showToast(`Failed to sync workbench state: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const refreshMetricsOnly = useCallback(async () => {
    try {
      const res = await fetch('/api/metrics');
      if (res.ok) {
        setMetrics(await res.json());
      }
    } catch {
      // Non-blocking refresh
    }
  }, []);

  const refreshRecordsAndMetrics = useCallback(async () => {
    const [recRes, metRes] = await Promise.all([fetch('/api/records'), fetch('/api/metrics')]);
    if (recRes.ok) {
      const recJson = await recRes.json();
      setRecords(recJson.records ?? []);
    }
    if (metRes.ok) {
      setMetrics(await metRes.json());
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleRunSingleTest = async (id: string) => {
    const res = await fetch(`/api/test-cases/${encodeURIComponent(id)}/run`, { method: 'POST' });
    if (res.ok) {
      const { testCase } = (await res.json()) as { testCase: TestCase };
      setTestCases((prev) => prev.map((t) => (t.id === id ? testCase : t)));
      await refreshMetricsOnly();
      showToast(`${id} executed: ${testCase.status}`);
    }
  };

  const handleRunBatchTests = async (ids?: string[]) => {
    setRunningBatch(true);
    try {
      const res = await fetch('/api/test-cases/run-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ids ? { ids } : {}),
      });
      if (res.ok) {
        const { testCases: updatedList, executedCount } = (await res.json()) as {
          testCases: TestCase[];
          executedCount: number;
        };
        const updatedMap = new Map(updatedList.map((tc) => [tc.id, tc]));
        setTestCases((prev) => prev.map((tc) => updatedMap.get(tc.id) ?? tc));
        await refreshMetricsOnly();
        showToast(`Executed ${executedCount} automated test cases.`);
      }
    } finally {
      setRunningBatch(false);
    }
  };

  const handleUpdateTestCase = async (
    id: string,
    patch: { status?: TestStatus; notes?: string },
  ) => {
    const res = await fetch(`/api/test-cases/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const { testCase } = (await res.json()) as { testCase: TestCase };
      setTestCases((prev) => prev.map((t) => (t.id === id ? testCase : t)));
      await refreshMetricsOnly();
      showToast(`Updated ${id}`);
    }
  };

  const handleResetTestSuite = async () => {
    const res = await fetch('/api/test-cases/reset', { method: 'POST' });
    if (res.ok) {
      const { testCases: resetList } = (await res.json()) as { testCases: TestCase[] };
      setTestCases(resetList);
      await refreshMetricsOnly();
      showToast('Test suite reset to initial STLC baseline.');
    }
  };

  const handleCreateDefect = async (input: {
    title: string;
    severity: BugSeverity;
    priority: BugPriority;
    module: TestModule;
    stepsToReproduce: string;
    expectedResult: string;
    actualResult: string;
    reportedBy: string;
  }): Promise<Defect | null> => {
    const res = await fetch('/api/defects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (res.ok) {
      const { defect } = (await res.json()) as { defect: Defect };
      setDefects((prev) => [defect, ...prev]);
      await refreshMetricsOnly();
      showToast(`Logged defect ${defect.id}`);
      return defect;
    }
    return null;
  };

  const handleUpdateDefect = async (
    id: string,
    patch: Partial<Pick<Defect, 'status' | 'severity' | 'priority' | 'title'>>,
  ) => {
    const res = await fetch(`/api/defects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const { defect } = (await res.json()) as { defect: Defect };
      setDefects((prev) => prev.map((d) => (d.id === id ? defect : d)));
      await refreshMetricsOnly();
      showToast(`Updated ${id}`);
    }
  };

  const handleDeleteDefect = async (id: string) => {
    const res = await fetch(`/api/defects/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setDefects((prev) => prev.filter((d) => d.id !== id));
      await refreshMetricsOnly();
      showToast(`Removed ${id}`);
    }
  };

  const handleExportMarkdown = () => {
    if (!metrics) return;
    downloadMarkdownReport({ summary: metrics, testCases, defects });
    showToast('Downloaded Markdown QA Report.');
  };

  const handleExportJson = () => {
    if (!metrics) return;
    downloadJsonReport({ summary: metrics, testCases, defects, records });
    showToast('Downloaded JSON QA Report.');
  };

  const activeNavLabel = NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Overview';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-blue-600 shrink-0"
          >
            <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="2" />
            <path
              d="M7 12.5L10.2 15.5L17 8.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            KrazyPulse
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Workbench Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2">
          <div className="text-xs font-medium text-slate-500 px-1">Export Suite Artifacts</div>
          <button
            type="button"
            onClick={handleExportMarkdown}
            disabled={!metrics}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            Download Markdown
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={!metrics}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            Download JSON
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold tracking-tight text-slate-900">
                KrazyPulse
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumbs Left + 1 Primary Action Right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="font-medium text-slate-700 whitespace-nowrap">QA Workbench</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-slate-900 truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleExportMarkdown}
              disabled={!metrics}
              data-testid="btn-export-report"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export QA Report
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewDashboard
              metrics={metrics}
              testCases={testCases}
              loading={loading}
              runningBatch={runningBatch}
              onRunAllTests={() => handleRunBatchTests()}
              onNavigateToModule={(mod) => {
                setRunnerModuleFilter(mod);
                setActiveTab('runner');
              }}
              onNavigateToTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'runner' && (
            <TestCaseRunner
              testCases={testCases}
              moduleFilter={runnerModuleFilter}
              onModuleFilterChange={setRunnerModuleFilter}
              onRunSingle={handleRunSingleTest}
              onRunBatch={handleRunBatchTests}
              onUpdateTestCase={handleUpdateTestCase}
              onResetSuite={handleResetTestSuite}
            />
          )}

          {activeTab === 'sandbox' && (
            <BoundarySandbox onRecordCreated={refreshRecordsAndMetrics} />
          )}

          {activeTab === 'api' && (
            <ApiInspector records={records} onRefreshRecords={refreshRecordsAndMetrics} />
          )}

          {activeTab === 'defects' && (
            <DefectTracker
              defects={defects}
              onCreateDefect={handleCreateDefect}
              onUpdateDefect={handleUpdateDefect}
              onDeleteDefect={handleDeleteDefect}
            />
          )}
        </main>
      </div>

      {/* Transient Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg shadow-md border border-slate-700"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
