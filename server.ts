import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { qaStore } from './server/qaStore.ts';
import type { BugPriority, BugSeverity, BugStatus, TestModule, TestStatus } from './src/types/qa.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_TEST_STATUSES = new Set<string>(['Passed', 'Failed', 'Blocked', 'Untested']);
const ALLOWED_SEVERITIES = new Set<string>(['Critical', 'Major', 'Minor', 'Trivial']);
const ALLOWED_PRIORITIES = new Set<string>(['P1', 'P2', 'P3', 'P4']);
const ALLOWED_BUG_STATUSES = new Set<string>(['Open', 'In Progress', 'Resolved', 'Closed']);
const ALLOWED_MODULES = new Set<string>([
  'User Registration',
  'Form Validation',
  'Order & Checkout Rules',
  'Record Lookup',
]);

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // Handle malformed JSON request bodies cleanly
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 400) {
        res.status(400).json({
          error: 'MALFORMED_JSON',
          code: 'ERR_MALFORMED_JSON',
          message: 'Request body contains invalid JSON syntax.',
        });
        return;
      }
      next(err);
    },
  );

  // Measure API latency for live dashboard telemetry
  app.use('/api', (req, res, next) => {
    const start = performance.now();
    res.on('finish', () => {
      if (req.path === '/metrics') return;
      const elapsed = Math.max(0.5, Math.round((performance.now() - start) * 10) / 10);
      qaStore.recordApiSample({
        method: req.method,
        path: `/api${req.path}`,
        status: res.statusCode,
        latencyMs: elapsed,
        timestamp: new Date().toISOString(),
      });
    });
    next();
  });

  // 1. Health endpoint
  app.get('/api/health', (_req, res) => {
    const metrics = qaStore.getMetrics();
    res.status(200).json({
      status: 'healthy',
      service: 'krazypulse-qa-workbench',
      uptimeSeconds: qaStore.getUptimeSeconds(),
      timestamp: new Date().toISOString(),
      counts: {
        records: metrics.totalRecords,
        testCases: metrics.totalTestCases,
        defects: metrics.totalDefects,
      },
    });
  });

  // 2. Records endpoints
  app.get('/api/records', (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const promoCode = typeof req.query.promoCode === 'string' ? req.query.promoCode : undefined;
    const records = qaStore.listRecords({ search, status, promoCode });
    res.status(200).json({
      records,
      total: records.length,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/records/validate', (req, res) => {
    const validation = qaStore.validatePayload(req.body);
    res.status(validation.status).json(validation);
  });

  app.post('/api/records', (req, res) => {
    const result = qaStore.createRecord(req.body);
    res.status(result.status).json(result.body);
  });

  app.get('/api/records/:id', (req, res) => {
    const record = qaStore.getRecordById(req.params.id);
    if (!record) {
      res.status(404).json({
        error: 'NOT_FOUND',
        code: 'ERR_RECORD_NOT_FOUND',
        message: `Record '${req.params.id}' was not found.`,
      });
      return;
    }
    res.status(200).json({ record });
  });

  app.delete('/api/records/:id', (req, res) => {
    const deleted = qaStore.deleteRecord(req.params.id);
    if (!deleted) {
      res.status(404).json({
        error: 'NOT_FOUND',
        code: 'ERR_RECORD_NOT_FOUND',
        message: `Record '${req.params.id}' was not found.`,
      });
      return;
    }
    res.status(200).json({ deleted: true, id: req.params.id });
  });

  // 3. Test cases endpoints
  app.get('/api/test-cases', (req, res) => {
    const moduleFilter = typeof req.query.module === 'string' ? req.query.module : undefined;
    const typeFilter = typeof req.query.type === 'string' ? req.query.type : undefined;
    const testCases = qaStore.listTestCases({ module: moduleFilter, type: typeFilter });
    res.status(200).json({ testCases, total: testCases.length });
  });

  app.post('/api/test-cases/run-batch', (req, res) => {
    const rawIds = req.body && typeof req.body === 'object' ? (req.body as { ids?: unknown }).ids : undefined;
    const ids = Array.isArray(rawIds) ? rawIds.filter((id): id is string => typeof id === 'string') : undefined;
    const updated = qaStore.runBatchTestCases(ids);
    res.status(200).json({
      executedCount: updated.length,
      testCases: updated,
    });
  });

  app.post('/api/test-cases/reset', (_req, res) => {
    const testCases = qaStore.resetTestCases();
    res.status(200).json({ testCases });
  });

  app.post('/api/test-cases/:id/run', (req, res) => {
    const updated = qaStore.executeTestCase(req.params.id);
    if (!updated) {
      res.status(404).json({
        error: 'NOT_FOUND',
        code: 'ERR_TEST_CASE_NOT_FOUND',
        message: `Test case '${req.params.id}' not found.`,
      });
      return;
    }
    res.status(200).json({ testCase: updated });
  });

  app.patch('/api/test-cases/:id', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const status = typeof body.status === 'string' ? body.status : undefined;
    if (status && !ALLOWED_TEST_STATUSES.has(status)) {
      res.status(422).json({
        error: 'UNPROCESSABLE_ENTITY',
        code: 'ERR_INVALID_TEST_STATUS',
        message: 'Status must be Passed, Failed, Blocked, or Untested.',
      });
      return;
    }
    const updated = qaStore.updateTestCase(req.params.id, {
      status: status as TestStatus | undefined,
      notes: typeof body.notes === 'string' ? body.notes : undefined,
      actualResult: typeof body.actualResult === 'string' ? body.actualResult : undefined,
    });
    if (!updated) {
      res.status(404).json({
        error: 'NOT_FOUND',
        code: 'ERR_TEST_CASE_NOT_FOUND',
        message: `Test case '${req.params.id}' not found.`,
      });
      return;
    }
    res.status(200).json({ testCase: updated });
  });

  // 4. Defects / Bug tracker endpoints
  app.get('/api/defects', (req, res) => {
    const severity = typeof req.query.severity === 'string' ? req.query.severity : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const moduleFilter = typeof req.query.module === 'string' ? req.query.module : undefined;
    const defects = qaStore.listDefects({ severity, status, module: moduleFilter });
    res.status(200).json({ defects, total: defects.length });
  });

  app.post('/api/defects', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const stepsToReproduce = typeof body.stepsToReproduce === 'string' ? body.stepsToReproduce.trim() : '';
    const expectedResult = typeof body.expectedResult === 'string' ? body.expectedResult.trim() : '';
    const actualResult = typeof body.actualResult === 'string' ? body.actualResult.trim() : '';
    const severity = typeof body.severity === 'string' ? body.severity : 'Major';
    const priority = typeof body.priority === 'string' ? body.priority : 'P2';
    const moduleVal = typeof body.module === 'string' ? body.module : 'Form Validation';
    const reportedBy = typeof body.reportedBy === 'string' ? body.reportedBy : undefined;

    if (!title || !stepsToReproduce || !expectedResult || !actualResult) {
      res.status(400).json({
        error: 'VALIDATION_BAD_REQUEST',
        code: 'ERR_MISSING_DEFECT_FIELDS',
        message: 'Title, steps to reproduce, expected result, and actual result are required.',
      });
      return;
    }

    if (
      !ALLOWED_SEVERITIES.has(severity) ||
      !ALLOWED_PRIORITIES.has(priority) ||
      !ALLOWED_MODULES.has(moduleVal)
    ) {
      res.status(422).json({
        error: 'UNPROCESSABLE_ENTITY',
        code: 'ERR_INVALID_DEFECT_ENUM',
        message: 'Invalid severity, priority, or module value.',
      });
      return;
    }

    const created = qaStore.createDefect({
      title,
      severity: severity as BugSeverity,
      priority: priority as BugPriority,
      module: moduleVal as TestModule,
      stepsToReproduce,
      expectedResult,
      actualResult,
      reportedBy,
    });

    res.status(201).json({ defect: created });
  });

  app.patch('/api/defects/:id', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (typeof body.status === 'string' && !ALLOWED_BUG_STATUSES.has(body.status)) {
      res.status(422).json({
        error: 'UNPROCESSABLE_ENTITY',
        code: 'ERR_INVALID_BUG_STATUS',
        message: 'Status must be Open, In Progress, Resolved, or Closed.',
      });
      return;
    }
    if (typeof body.severity === 'string' && !ALLOWED_SEVERITIES.has(body.severity)) {
      res.status(422).json({
        error: 'UNPROCESSABLE_ENTITY',
        code: 'ERR_INVALID_BUG_SEVERITY',
        message: 'Invalid severity.',
      });
      return;
    }
    if (typeof body.priority === 'string' && !ALLOWED_PRIORITIES.has(body.priority)) {
      res.status(422).json({
        error: 'UNPROCESSABLE_ENTITY',
        code: 'ERR_INVALID_BUG_PRIORITY',
        message: 'Invalid priority.',
      });
      return;
    }

    const updated = qaStore.updateDefect(req.params.id, {
      title: typeof body.title === 'string' ? body.title : undefined,
      status: typeof body.status === 'string' ? (body.status as BugStatus) : undefined,
      severity: typeof body.severity === 'string' ? (body.severity as BugSeverity) : undefined,
      priority: typeof body.priority === 'string' ? (body.priority as BugPriority) : undefined,
      stepsToReproduce: typeof body.stepsToReproduce === 'string' ? body.stepsToReproduce : undefined,
      expectedResult: typeof body.expectedResult === 'string' ? body.expectedResult : undefined,
      actualResult: typeof body.actualResult === 'string' ? body.actualResult : undefined,
    });

    if (!updated) {
      res.status(404).json({
        error: 'NOT_FOUND',
        code: 'ERR_DEFECT_NOT_FOUND',
        message: `Defect '${req.params.id}' not found.`,
      });
      return;
    }
    res.status(200).json({ defect: updated });
  });

  app.delete('/api/defects/:id', (req, res) => {
    const deleted = qaStore.deleteDefect(req.params.id);
    if (!deleted) {
      res.status(404).json({
        error: 'NOT_FOUND',
        code: 'ERR_DEFECT_NOT_FOUND',
        message: `Defect '${req.params.id}' not found.`,
      });
      return;
    }
    res.status(200).json({ deleted: true, id: req.params.id });
  });

  // 5. Metrics & Report endpoints
  app.get('/api/metrics', (_req, res) => {
    res.status(200).json(qaStore.getMetrics());
  });

  app.get('/api/report', (_req, res) => {
    const metrics = qaStore.getMetrics();
    const testCases = qaStore.listTestCases();
    const defects = qaStore.listDefects();
    const records = qaStore.listRecords();
    res.status(200).json({
      reportTitle: 'KrazyPulse QA Workbench Execution & Defect Report',
      generatedAt: new Date().toISOString(),
      summary: metrics,
      testCases,
      defects,
      records,
    });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT ?? 3000);
  const isProduction = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`KrazyPulse QA Workbench listening on http://localhost:${port}`);
  });
}

startServer();
