import { useMemo, useState } from 'react';
import { Check, Copy, Play, RefreshCw } from 'lucide-react';
import type { TestRecord } from '../types/qa';

interface ApiInspectorProps {
  records: TestRecord[];
  onRefreshRecords: () => Promise<void>;
}

interface EndpointPreset {
  id: string;
  label: string;
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  description: string;
  body?: string;
}

const ENDPOINT_PRESETS: EndpointPreset[] = [
  {
    id: 'health',
    label: 'Service Health Check',
    method: 'GET',
    path: '/api/health',
    description: 'Returns service health, uptime seconds, and live entity counts.',
  },
  {
    id: 'list-records',
    label: 'List / Filter Records',
    method: 'GET',
    path: '/api/records',
    description: 'Lists stored QA test records. Supports ?search=, ?status=, ?promoCode=.',
  },
  {
    id: 'validate-invalid',
    label: 'Validate Boundary Failure (422)',
    method: 'POST',
    path: '/api/records/validate',
    description: 'Validates payload rules and returns structured 400 or 422 field errors.',
    body: JSON.stringify(
      {
        username: 'qa_boundary_test',
        email: 'invalid-email-no-tld@internal',
        ageOrQuantity: 101,
        amount: 250.0,
        promoCode: 'QA2026',
      },
      null,
      2,
    ),
  },
  {
    id: 'create-record',
    label: 'Create Record (201 / 409)',
    method: 'POST',
    path: '/api/records',
    description: 'Creates a new record (201 Created) or rejects duplicates (409 Conflict).',
    body: JSON.stringify(
      {
        username: 'api_runner_user',
        email: 'api.runner@krazypulse.dev',
        ageOrQuantity: 15,
        amount: 199.99,
        promoCode: 'RUN2026',
      },
      null,
      2,
    ),
  },
  {
    id: 'get-found',
    label: 'Get Existing Record (200)',
    method: 'GET',
    path: '/api/records/REC-1001',
    description: 'Fetches record REC-1001 with HTTP 200 OK.',
  },
  {
    id: 'get-not-found',
    label: 'Get Missing Record (404)',
    method: 'GET',
    path: '/api/records/REC-9999',
    description: 'Verifies 404 Not Found structured error response.',
  },
];

export function ApiInspector({ records, onRefreshRecords }: ApiInspectorProps) {
  const [method, setMethod] = useState<'GET' | 'POST' | 'DELETE'>('GET');
  const [urlPath, setUrlPath] = useState<string>('/api/health');
  const [requestBody, setRequestBody] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [responseState, setResponseState] = useState<{
    status: number;
    statusText: string;
    latencyMs: number;
    bytes: number;
    bodyText: string;
  } | null>(null);

  const selectPreset = (preset: EndpointPreset) => {
    setMethod(preset.method);
    setUrlPath(preset.path);
    setRequestBody(preset.body ?? '');
  };

  const curlCommand = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const fullUrl = `${base}${urlPath.startsWith('/') ? urlPath : `/${urlPath}`}`;
    if (method === 'GET' || method === 'DELETE') {
      return `curl -i -X ${method} "${fullUrl}"`;
    }
    const compactBody = requestBody.trim()
      ? requestBody.replace(/\s+/g, ' ').replace(/'/g, "\\'")
      : '{}';
    return `curl -i -X ${method} "${fullUrl}" -H "Content-Type: application/json" -d '${compactBody}'`;
  }, [method, urlPath, requestBody]);

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(curlCommand);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
    } catch {
      // Fallback ignored in non-clipboard contexts
    }
  };

  const handleSend = async () => {
    setSending(true);
    const start = performance.now();
    try {
      const target = urlPath.startsWith('/') ? urlPath : `/${urlPath}`;
      const init: RequestInit = { method };
      if (method === 'POST') {
        init.headers = { 'Content-Type': 'application/json' };
        init.body = requestBody.trim() || '{}';
      }
      const res = await fetch(target, init);
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      const rawText = await res.text();
      let formatted = rawText;
      try {
        formatted = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        // Keep raw text
      }
      setResponseState({
        status: res.status,
        statusText: res.statusText,
        latencyMs,
        bytes: new Blob([rawText]).size,
        bodyText: formatted,
      });
      if (target.startsWith('/api/records') && (method === 'POST' || method === 'DELETE')) {
        await onRefreshRecords();
      }
    } catch (err) {
      setResponseState({
        status: 0,
        statusText: 'Network Error',
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
        bytes: 0,
        bodyText: String(err),
      });
    } finally {
      setSending(false);
    }
  };

  const statusColor = responseState
    ? responseState.status >= 200 && responseState.status < 300
      ? 'text-emerald-700'
      : responseState.status === 409
        ? 'text-amber-700'
        : 'text-rose-700'
    : 'text-slate-600';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Live REST API & Endpoint Inspector
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Send live requests to Express endpoints, edit JSON request payloads, inspect HTTP responses, and copy curl snippets.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Endpoint Presets */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Mock REST Endpoints</h2>
          </div>
          <div className="divide-y divide-slate-200">
            {ENDPOINT_PRESETS.map((preset) => {
              const isSelected = urlPath === preset.path && method === preset.method;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{preset.label}</span>
                    <span className="font-mono text-[11px] font-semibold text-blue-700">
                      {preset.method}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-600 truncate">
                    {preset.path}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Request Builder & Response Viewer */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            {/* Request Bar */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                aria-label="HTTP Method"
                value={method}
                onChange={(e) => setMethod(e.target.value as 'GET' | 'POST' | 'DELETE')}
                className="h-10 px-3 text-xs font-mono font-semibold bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="DELETE">DELETE</option>
              </select>
              <input
                aria-label="Endpoint URL Path"
                type="text"
                value={urlPath}
                onChange={(e) => setUrlPath(e.target.value)}
                className="flex-1 h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={sending}
                data-testid="btn-send-api"
                className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                {sending ? 'Sending...' : 'Send Request'}
              </button>
            </div>

            {/* JSON Request Body Editor */}
            {method === 'POST' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="api-json-body" className="text-xs font-semibold text-slate-700">
                    Request JSON Body
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        setRequestBody(JSON.stringify(JSON.parse(requestBody), null, 2));
                      } catch {
                        // Ignore invalid JSON during formatting
                      }
                    }}
                    className="text-xs text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    Format JSON
                  </button>
                </div>
                <textarea
                  id="api-json-body"
                  rows={7}
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            )}

            {/* Copyable curl Command */}
            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-medium text-slate-500">Equivalent curl Command</span>
                <button
                  type="button"
                  onClick={handleCopyCurl}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  {copiedCurl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCurl ? 'Copied' : 'Copy curl'}
                </button>
              </div>
              <pre className="text-xs font-mono bg-slate-100 text-slate-800 p-2.5 rounded-md overflow-x-auto">
                {curlCommand}
              </pre>
            </div>
          </div>

          {/* Response Output */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-sm font-semibold text-slate-900">Response Payload</h2>
              {responseState && (
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span data-testid="api-response-status" className={`font-semibold ${statusColor}`}>
                    {responseState.status} {responseState.statusText}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600">{responseState.latencyMs} ms</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600">{responseState.bytes} bytes</span>
                </div>
              )}
            </div>
            {!responseState ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Click Send Request to inspect live server output.
              </div>
            ) : (
              <pre
                data-testid="api-response-body"
                className="p-5 text-xs font-mono bg-slate-900 text-slate-100 overflow-x-auto max-h-96"
              >
                {responseState.bodyText}
              </pre>
            )}
          </div>
        </div>
      </div>

      {/* Live Stored Records Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Active Backend Records ({records.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any Record ID to load GET /api/records/:id in the inspector above.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshRecords}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4">Record ID</th>
                <th className="py-2.5 px-4">Username</th>
                <th className="py-2.5 px-4">Email</th>
                <th className="py-2.5 px-3 text-right">Qty / Age</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-4">Promo Code</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {records.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono">
                    <button
                      type="button"
                      onClick={() => {
                        setMethod('GET');
                        setUrlPath(`/api/records/${rec.id}`);
                      }}
                      className="text-blue-600 hover:underline font-medium cursor-pointer"
                    >
                      {rec.id}
                    </button>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-900">{rec.username}</td>
                  <td className="py-2.5 px-4 text-slate-700">{rec.email}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                    {rec.ageOrQuantity}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                    ${rec.amount.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-600">
                    {rec.promoCode ?? '—'}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">{rec.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
