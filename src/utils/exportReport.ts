import type { Defect, QaMetricsSummary, TestCase, TestRecord } from '../types/qa';

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonReport(payload: {
  summary: QaMetricsSummary;
  testCases: TestCase[];
  defects: Defect[];
  records: TestRecord[];
}): void {
  const report = {
    reportTitle: 'KrazyPulse QA Workbench Execution & Defect Report',
    generatedAt: new Date().toISOString(),
    ...payload,
  };
  triggerDownload(
    `krazypulse-qa-report-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(report, null, 2),
    'application/json',
  );
}

export function downloadMarkdownReport(payload: {
  summary: QaMetricsSummary;
  testCases: TestCase[];
  defects: Defect[];
}): void {
  const { summary, testCases, defects } = payload;
  const lines: string[] = [
    '# KrazyPulse QA Workbench — Execution & Defect Report',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Executive QA Summary',
    '',
    `- **Total Test Cases:** ${summary.totalTestCases}`,
    `- **Executed:** ${summary.executedTestCases} (${summary.completionPercent}% completion)`,
    `- **Passed:** ${summary.passedCount}`,
    `- **Failed:** ${summary.failedCount}`,
    `- **Blocked:** ${summary.blockedCount}`,
    `- **Pass Rate (Executed):** ${summary.passRatePercent}%`,
    `- **Average API Latency:** ${summary.avgApiLatencyMs} ms`,
    `- **Open Defects:** Critical (${summary.openDefectsBySeverity.Critical}), Major (${summary.openDefectsBySeverity.Major}), Minor (${summary.openDefectsBySeverity.Minor}), Trivial (${summary.openDefectsBySeverity.Trivial})`,
    '',
    '## Test Case Execution Matrix',
    '',
    '| ID | Module | Type | Priority | Status | Duration (ms) | Title |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...testCases.map(
      (tc) =>
        `| ${tc.id} | ${tc.module} | ${tc.type} | ${tc.priority} | ${tc.status} | ${tc.executionDurationMs ?? '-'} | ${tc.title.replace(/\|/g, '\\|')} |`,
    ),
    '',
    '## Defect Log',
    '',
    '| Bug ID | Severity | Priority | Status | Module | Title |',
    '| --- | --- | --- | --- | --- | --- |',
    ...defects.map(
      (d) =>
        `| ${d.id} | ${d.severity} | ${d.priority} | ${d.status} | ${d.module} | ${d.title.replace(/\|/g, '\\|')} |`,
    ),
    '',
  ];

  triggerDownload(
    `krazypulse-qa-report-${new Date().toISOString().slice(0, 10)}.md`,
    lines.join('\n'),
    'text/markdown',
  );
}

export function downloadDefectsJson(defects: Defect[]): void {
  triggerDownload(
    `krazypulse-defects-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(defects, null, 2),
    'application/json',
  );
}

export function downloadDefectsCsv(defects: Defect[]): void {
  const escapeCsv = (val: string): string => {
    const clean = val.replace(/"/g, '""');
    return `"${clean}"`;
  };
  const header = [
    'Bug ID',
    'Title',
    'Severity',
    'Priority',
    'Module',
    'Status',
    'Steps to Reproduce',
    'Expected Result',
    'Actual Result',
    'Reported By',
    'Updated At',
  ].join(',');
  const rows = defects.map((d) =>
    [
      d.id,
      d.title,
      d.severity,
      d.priority,
      d.module,
      d.status,
      d.stepsToReproduce,
      d.expectedResult,
      d.actualResult,
      d.reportedBy,
      d.updatedAt,
    ]
      .map(escapeCsv)
      .join(','),
  );
  triggerDownload(
    `krazypulse-defects-${new Date().toISOString().slice(0, 10)}.csv`,
    [header, ...rows].join('\n'),
    'text/csv',
  );
}
