import { ArrowRight, Play } from 'lucide-react';
import type { QaMetricsSummary, TestCase, TestModule } from '../types/qa';

interface OverviewDashboardProps {
  metrics: QaMetricsSummary | null;
  testCases: TestCase[];
  loading: boolean;
  runningBatch: boolean;
  onRunAllTests: () => void;
  onNavigateToModule: (module: TestModule) => void;
  onNavigateToTab: (tab: 'runner' | 'sandbox' | 'api' | 'defects') => void;
}

const MODULES: TestModule[] = [
  'User Registration',
  'Form Validation',
  'Order & Checkout Rules',
  'Record Lookup',
];

export function OverviewDashboard({
  metrics,
  testCases,
  loading,
  runningBatch,
  onRunAllTests,
  onNavigateToModule,
  onNavigateToTab,
}: OverviewDashboardProps) {
  if (loading || !metrics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-28 bg-white border border-slate-200 rounded-lg animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  const totalOpenDefects =
    metrics.openDefectsBySeverity.Critical +
    metrics.openDefectsBySeverity.Major +
    metrics.openDefectsBySeverity.Minor +
    metrics.openDefectsBySeverity.Trivial;

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Quality Assurance Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live test execution coverage, defect severity distribution, and REST endpoint latency across active STLC suites.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRunAllTests}
            disabled={runningBatch}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Play className="w-4 h-4" />
            {runningBatch ? 'Executing Suite...' : 'Run All Automated Checks'}
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Total Test Cases</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.totalTestCases}
            </span>
            <span className="text-xs text-slate-600 font-mono tabular-nums">
              {metrics.completionPercent}% executed
            </span>
          </div>
          <div className="mt-3 text-xs text-slate-500 font-mono tabular-nums">
            {metrics.executedTestCases} run · {metrics.untestedCount} untested
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Pass Rate (Executed)</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold text-emerald-700 font-mono tabular-nums">
              {metrics.passRatePercent}%
            </span>
            <span className="text-xs text-slate-600 font-mono tabular-nums">
              {metrics.passedCount} passed
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs text-slate-600 font-mono tabular-nums">
            <span className="text-rose-700">{metrics.failedCount} failed</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700">{metrics.blockedCount} blocked</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Open Bugs by Severity</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {totalOpenDefects}
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {metrics.totalDefects} total logged
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums">
            <span className="text-rose-700 font-medium">
              {metrics.openDefectsBySeverity.Critical} Crit
            </span>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="text-amber-700 font-medium">
              {metrics.openDefectsBySeverity.Major} Maj
            </span>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="text-slate-600">
              {metrics.openDefectsBySeverity.Minor} Min
            </span>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="text-slate-500">
              {metrics.openDefectsBySeverity.Trivial} Triv
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Average API Latency</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.avgApiLatencyMs}
              <span className="ml-1 text-base font-normal text-slate-500">ms</span>
            </span>
            <span className="text-xs text-slate-600 font-mono tabular-nums">
              {metrics.totalRecords} records
            </span>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            Rolling mean over last {metrics.recentApiSamples.length} requests
          </div>
        </div>
      </div>

      {/* Main Content Grid: Module Coverage + Live API Latency */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Module Execution Coverage Table */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                STLC Module Execution Matrix
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any module row to inspect and execute its test cases.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab('runner')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Test Runner
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Module</th>
                  <th className="py-2.5 px-3 text-right">Cases</th>
                  <th className="py-2.5 px-3 text-right">Passed</th>
                  <th className="py-2.5 px-3 text-right">Failed</th>
                  <th className="py-2.5 px-3 text-right">Pass Rate</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {MODULES.map((mod) => {
                  const modCases = testCases.filter((tc) => tc.module === mod);
                  const passed = modCases.filter((tc) => tc.status === 'Passed').length;
                  const failed = modCases.filter((tc) => tc.status === 'Failed').length;
                  const executed = modCases.filter((tc) => tc.status !== 'Untested').length;
                  const passRate = executed > 0 ? Math.round((passed / executed) * 100) : 0;

                  return (
                    <tr
                      key={mod}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3 px-5 font-medium text-slate-900">{mod}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {modCases.length}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">
                        {passed}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-rose-700">
                        {failed}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">
                        {executed > 0 ? `${passRate}%` : '—'}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigateToModule(mod)}
                          className="text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer whitespace-nowrap"
                        >
                          Filter Cases
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent API Requests Telemetry */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Endpoint Responses
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Actual server-measured status codes and turnaround times.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab('api')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              API Inspector
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Method & Path</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                  <th className="py-2.5 px-4 text-right">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {metrics.recentApiSamples.slice(0, 7).map((sample, idx) => {
                  const statusColor =
                    sample.status >= 200 && sample.status < 300
                      ? 'text-emerald-700'
                      : sample.status >= 400
                        ? 'text-rose-700'
                        : 'text-amber-700';

                  return (
                    <tr key={`${sample.timestamp}-${idx}`} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono text-slate-800 truncate max-w-[220px]">
                        <span className="font-semibold text-slate-900 mr-2">{sample.method}</span>
                        <span>{sample.path}</span>
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${statusColor}`}>
                        {sample.status}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                        {sample.latencyMs} ms
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Quick QA Workflows */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <h2 className="text-base font-semibold text-slate-900">Quick Verification Workflows</h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="pt-3 md:pt-0 md:pr-4">
            <div className="text-sm font-semibold text-slate-900">1. Boundary & Negative Sandbox</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Trigger min/max edges, malformed email formats, and duplicate 409 conflicts with one-click preset payloads.
            </p>
            <button
              type="button"
              onClick={() => onNavigateToTab('sandbox')}
              className="mt-3 text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
            >
              Launch Boundary Sandbox
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="pt-3 md:pt-0 md:px-4">
            <div className="text-sm font-semibold text-slate-900">2. REST Contract Inspector</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Send custom JSON payloads to live Express endpoints, inspect HTTP status codes, and copy curl commands.
            </p>
            <button
              type="button"
              onClick={() => onNavigateToTab('api')}
              className="mt-3 text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
            >
              Open API Inspector
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="pt-3 md:pt-0 md:pl-4">
            <div className="text-sm font-semibold text-slate-900">3. Defect Triage & Export</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Log reproduction steps, update severity/status transitions, and export bug reports to CSV or JSON.
            </p>
            <button
              type="button"
              onClick={() => onNavigateToTab('defects')}
              className="mt-3 text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
            >
              Manage Defect Board
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
