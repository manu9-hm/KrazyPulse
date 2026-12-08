import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, Send, XCircle } from 'lucide-react';
import type { ValidationResponse } from '../types/qa';

interface BoundarySandboxProps {
  onRecordCreated: () => Promise<void>;
}

interface SandboxFormState {
  username: string;
  email: string;
  ageOrQuantity: string;
  amount: string;
  promoCode: string;
}

interface PresetScenario {
  id: string;
  label: string;
  expectedHttp: string;
  values: SandboxFormState;
}

const PRESETS: PresetScenario[] = [
  {
    id: 'valid',
    label: 'Valid',
    expectedHttp: '200 / 201',
    values: {
      username: 'qa_sandbox_01',
      email: 'sandbox.qa01@krazypulse.dev',
      ageOrQuantity: '25',
      amount: '149.95',
      promoCode: 'QA2026',
    },
  },
  {
    id: 'boundary-min',
    label: 'Boundary Min',
    expectedHttp: '200 OK',
    values: {
      username: 'abc',
      email: 'a@b.co',
      ageOrQuantity: '1',
      amount: '0.01',
      promoCode: 'MIN1',
    },
  },
  {
    id: 'boundary-max',
    label: 'Boundary Max',
    expectedHttp: '200 OK',
    values: {
      username: 'user_max_len_24_chars_01',
      email: 'max.boundary@krazypulse.dev',
      ageOrQuantity: '100',
      amount: '9999.99',
      promoCode: 'MAXLIMIT2026',
    },
  },
  {
    id: 'invalid-format',
    label: 'Invalid Format',
    expectedHttp: '422 Unprocessable',
    values: {
      username: 'bad user!',
      email: 'malformed@nodomain',
      ageOrQuantity: '101',
      amount: '19.995',
      promoCode: 'bad-code!',
    },
  },
  {
    id: 'missing-required',
    label: 'Missing Required',
    expectedHttp: '400 Bad Request',
    values: {
      username: '',
      email: '',
      ageOrQuantity: '',
      amount: '',
      promoCode: '',
    },
  },
  {
    id: 'duplicate',
    label: 'Duplicate Submission',
    expectedHttp: '409 Conflict (POST)',
    values: {
      username: 'qa_elena_vance',
      email: 'elena.vance@krazypulse.dev',
      ageOrQuantity: '12',
      amount: '249.50',
      promoCode: 'QA2026',
    },
  },
];

const VALIDATION_RULES = [
  { field: 'username', rule: 'Required · 3–24 chars · ^[a-zA-Z0-9_-]+$' },
  { field: 'email', rule: 'Required · RFC format with domain and TLD' },
  { field: 'ageOrQuantity', rule: 'Required · Whole integer in [1, 100]' },
  { field: 'amount', rule: 'Required · Decimal in [0.01, 9999.99], max 2 decimals' },
  { field: 'promoCode', rule: 'Optional · 4–12 uppercase alphanumeric ^[A-Z0-9]+$' },
];

export function BoundarySandbox({ onRecordCreated }: BoundarySandboxProps) {
  const [form, setForm] = useState<SandboxFormState>(PRESETS[0].values);
  const [activePreset, setActivePreset] = useState<string>('valid');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{
    endpoint: string;
    httpStatus: number;
    latencyMs: number;
    payload: ValidationResponse | Record<string, unknown>;
  } | null>(null);

  const buildRequestBody = () => {
    const qtyNum = form.ageOrQuantity.trim() === '' ? '' : Number(form.ageOrQuantity);
    const amountNum = form.amount.trim() === '' ? '' : Number(form.amount);
    return {
      username: form.username,
      email: form.email,
      ageOrQuantity:
        form.ageOrQuantity.trim() === '' || Number.isNaN(qtyNum) ? form.ageOrQuantity : qtyNum,
      amount: form.amount.trim() === '' || Number.isNaN(amountNum) ? form.amount : amountNum,
      promoCode: form.promoCode,
    };
  };

  const applyPreset = (preset: PresetScenario) => {
    setForm(preset.values);
    setActivePreset(preset.id);
  };

  const runRequest = async (mode: 'validate' | 'create') => {
    setSubmitting(true);
    const endpoint = mode === 'validate' ? '/api/records/validate' : '/api/records';
    const start = performance.now();
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildRequestBody()),
      });
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      const data = await response.json();
      setLastResult({
        endpoint: `POST ${endpoint}`,
        httpStatus: response.status,
        latencyMs,
        payload: data,
      });
      if (mode === 'create' && response.status === 201) {
        await onRecordCreated();
      }
    } catch (err) {
      setLastResult({
        endpoint: `POST ${endpoint}`,
        httpStatus: 500,
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
        payload: { error: 'NETWORK_ERROR', message: String(err) },
      });
    } finally {
      setSubmitting(false);
    }
  };

  const statusTone = lastResult
    ? lastResult.httpStatus >= 200 && lastResult.httpStatus < 300
      ? 'text-emerald-700'
      : lastResult.httpStatus === 409
        ? 'text-amber-700'
        : 'text-rose-700'
    : 'text-slate-600';

  const fieldErrors =
    lastResult && 'fieldErrors' in lastResult.payload && Array.isArray(lastResult.payload.fieldErrors)
      ? (lastResult.payload.fieldErrors as Array<{
          field: string;
          code: string;
          message: string;
          rule: string;
        }>)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Boundary & Negative Input Sandbox
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Probe edge-case boundaries, malformed inputs, missing required keys, and duplicate conflict responses against the live API.
        </p>
      </div>

      {/* Quick-Fill Scenario Presets */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="text-xs font-medium text-slate-500 mb-2.5">Quick-Fill QA Scenarios</div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-testid={`preset-${preset.id}`}
              onClick={() => applyPreset(preset)}
              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activePreset === preset.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{preset.label}</span>
              <span
                className={`ml-2 font-mono text-[11px] ${
                  activePreset === preset.id ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                {preset.expectedHttp}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Split: Form Left / Inspector Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form & Validation Contract */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Test Input Payload</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Edit fields manually or select a preset above, then validate or persist.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runRequest('validate');
            }}
            className="p-5 space-y-4"
          >
            <div>
              <label htmlFor="sb-username" className="block text-xs font-medium text-slate-700">
                Username
              </label>
              <input
                id="sb-username"
                name="username"
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="e.g. qa_engineer_01"
                className="mt-1 w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="sb-email" className="block text-xs font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="sb-email"
                name="email"
                type="text"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="e.g. qa@krazypulse.dev"
                className="mt-1 w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sb-qty" className="block text-xs font-medium text-slate-700">
                  Age / Quantity (1–100)
                </label>
                <input
                  id="sb-qty"
                  name="ageOrQuantity"
                  type="text"
                  value={form.ageOrQuantity}
                  onChange={(e) => setForm({ ...form, ageOrQuantity: e.target.value })}
                  placeholder="1 - 100"
                  className="mt-1 w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label htmlFor="sb-amount" className="block text-xs font-medium text-slate-700">
                  Amount (0.01–9999.99)
                </label>
                <input
                  id="sb-amount"
                  name="amount"
                  type="text"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="0.01 - 9999.99"
                  className="mt-1 w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sb-promo" className="block text-xs font-medium text-slate-700">
                Promo / Reference Code (Optional)
              </label>
              <input
                id="sb-promo"
                name="promoCode"
                type="text"
                value={form.promoCode}
                onChange={(e) => setForm({ ...form, promoCode: e.target.value })}
                placeholder="e.g. QA2026"
                className="mt-1 w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                data-testid="btn-validate-payload"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                Validate Payload
              </button>
              <button
                type="button"
                disabled={submitting}
                data-testid="btn-create-record"
                onClick={() => runRequest('create')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                Submit & Persist (POST)
              </button>
            </div>
          </form>

          {/* Validation Rules Reference */}
          <div className="px-5 py-4 border-t border-slate-200 bg-slate-50/60">
            <h3 className="text-xs font-semibold text-slate-700 mb-2">
              Server Validation Rules Contract
            </h3>
            <dl className="space-y-1.5 text-xs">
              {VALIDATION_RULES.map((item) => (
                <div key={item.field} className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="font-mono font-medium text-slate-800">{item.field}</dt>
                  <dd className="text-slate-600">{item.rule}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Right: Actual vs Expected Response Inspector */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Verification Output
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect HTTP status code, server latency, and structured field diagnostics.
              </p>
            </div>
            {lastResult && (
              <div className="text-right font-mono tabular-nums">
                <div data-testid="sandbox-http-status" className={`text-sm font-semibold ${statusTone}`}>
                  HTTP {lastResult.httpStatus}
                </div>
                <div className="text-xs text-slate-500">{lastResult.latencyMs} ms</div>
              </div>
            )}
          </div>

          {!lastResult ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-800">No verification executed yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Select a quick-fill scenario or edit the inputs, then click Validate Payload or Submit & Persist.
              </p>
            </div>
          ) : (
            <div className="p-5 space-y-5">
              {/* Summary Status Line */}
              <div className="flex items-start gap-2.5 pb-4 border-b border-slate-200">
                {lastResult.httpStatus >= 200 && lastResult.httpStatus < 300 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                ) : lastResult.httpStatus === 409 ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-mono text-slate-500">{lastResult.endpoint}</div>
                  <div className="text-sm font-medium text-slate-900 mt-0.5">
                    {String((lastResult.payload as { message?: string }).message ?? 'Completed')}
                  </div>
                </div>
              </div>

              {/* Field Errors Table */}
              {fieldErrors.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-rose-700 mb-2">
                    Field Validation Failures ({fieldErrors.length})
                  </h3>
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-200">
                    {fieldErrors.map((fe, idx) => (
                      <div key={`${fe.field}-${idx}`} className="p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-slate-900">{fe.field}</span>
                          <span className="font-mono text-rose-700">{fe.code}</span>
                        </div>
                        <p className="mt-1 text-slate-700">{fe.message}</p>
                        <div className="mt-1 font-mono text-[11px] text-slate-500">
                          Rule: {fe.rule}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Passed Checks */}
              {'checksPassed' in lastResult.payload &&
                Array.isArray(lastResult.payload.checksPassed) &&
                lastResult.payload.checksPassed.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-emerald-700 mb-1.5">
                      Passed Rule Checks
                    </h3>
                    <ul className="space-y-1 text-xs font-mono text-slate-700">
                      {(lastResult.payload.checksPassed as string[]).map((c) => (
                        <li key={c} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {/* Raw JSON Payload */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-1.5">
                  Raw Response JSON
                </h3>
                <pre
                  data-testid="sandbox-response-json"
                  className="text-xs font-mono bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto max-h-80"
                >
                  {JSON.stringify(lastResult.payload, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
