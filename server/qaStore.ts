import type {
  ApiMetricSample,
  BugPriority,
  BugSeverity,
  BugStatus,
  Defect,
  FieldValidationError,
  QaMetricsSummary,
  TestCase,
  TestModule,
  TestRecord,
  TestStatus,
  ValidationResponse,
} from '../src/types/qa.ts';

const INITIAL_RECORDS: TestRecord[] = [
  {
    id: 'REC-1001',
    username: 'qa_elena_vance',
    email: 'elena.vance@krazypulse.dev',
    ageOrQuantity: 12,
    amount: 249.5,
    promoCode: 'QA2026',
    status: 'Verified',
    createdAt: '2026-12-01T09:15:00.000Z',
  },
  {
    id: 'REC-1002',
    username: 'marcus_chen',
    email: 'marcus.chen@krazypulse.dev',
    ageOrQuantity: 1,
    amount: 0.01,
    promoCode: null,
    status: 'Active',
    createdAt: '2026-12-02T14:22:00.000Z',
  },
  {
    id: 'REC-1003',
    username: 'priya_nair_sdet',
    email: 'priya.nair@krazypulse.dev',
    ageOrQuantity: 100,
    amount: 9999.99,
    promoCode: 'MAXLIMIT',
    status: 'Verified',
    createdAt: '2026-12-03T11:05:00.000Z',
  },
  {
    id: 'REC-1004',
    username: 'lucas_meyer',
    email: 'lucas.meyer@krazypulse.dev',
    ageOrQuantity: 25,
    amount: 149.0,
    promoCode: 'SAVE20',
    status: 'Pending',
    createdAt: '2026-12-04T16:40:00.000Z',
  },
];

const INITIAL_TEST_CASES: TestCase[] = [
  {
    id: 'TC-REG-001',
    title: 'Register valid user with standard alphanumeric username and email',
    module: 'User Registration',
    type: 'Functional',
    priority: 'P1',
    preconditions: 'Username and email do not exist in active records.',
    steps: [
      'Enter valid username (3-24 chars, alphanumeric/underscore).',
      'Enter valid RFC-compliant email address.',
      'Submit POST /api/records payload.',
    ],
    expectedResult: 'HTTP 201 Created returned with generated REC-XXXX ID.',
    actualResult: 'HTTP 201 Created returned with REC-1005 and normalized email.',
    status: 'Passed',
    notes: 'Verified in sprint regression smoke suite.',
    lastExecutedAt: '2026-12-08T04:10:00.000Z',
    executionDurationMs: 14,
    endpointTarget: 'POST /api/records',
    samplePayload: {
      username: 'sdet_smoke_user',
      email: 'smoke.user@krazypulse.dev',
      ageOrQuantity: 10,
      amount: 99.95,
      promoCode: 'QA2026',
    },
    expectedHttpStatus: 201,
  },
  {
    id: 'TC-REG-002',
    title: 'Reject duplicate email registration with 409 Conflict',
    module: 'User Registration',
    type: 'Negative',
    priority: 'P1',
    preconditions: 'Record with email elena.vance@krazypulse.dev already exists.',
    steps: [
      'Submit POST /api/records using existing email elena.vance@krazypulse.dev.',
      'Inspect HTTP status code and conflict error payload.',
    ],
    expectedResult: 'HTTP 409 Conflict with ERR_DUPLICATE_RECORD and conflicting field.',
    actualResult: 'HTTP 409 Conflict returned identifying email field on REC-1001.',
    status: 'Passed',
    notes: 'Case-insensitive email matching confirmed.',
    lastExecutedAt: '2026-12-08T04:12:00.000Z',
    executionDurationMs: 9,
    endpointTarget: 'POST /api/records',
    samplePayload: {
      username: 'new_alias_user',
      email: 'ELENA.VANCE@krazypulse.dev',
      ageOrQuantity: 5,
      amount: 45.0,
      promoCode: '',
    },
    expectedHttpStatus: 409,
  },
  {
    id: 'TC-REG-003',
    title: 'Username minimum length boundary (3 characters accepted, 2 rejected)',
    module: 'User Registration',
    type: 'Boundary',
    priority: 'P2',
    preconditions: 'Validation service available.',
    steps: [
      'Validate username "ab" (length 2) via POST /api/records/validate.',
      'Validate username "abc" (length 3) via POST /api/records/validate.',
    ],
    expectedResult: 'Length 2 returns 422 ERR_USERNAME_FORMAT; length 3 returns 200 OK.',
    actualResult: 'Not yet executed in current cycle.',
    status: 'Untested',
    notes: '',
    lastExecutedAt: null,
    executionDurationMs: null,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'ab',
      email: 'min.boundary@krazypulse.dev',
      ageOrQuantity: 1,
      amount: 10.0,
      promoCode: '',
    },
    expectedHttpStatus: 422,
  },
  {
    id: 'TC-REG-004',
    title: 'Reject username containing special symbols or whitespace',
    module: 'User Registration',
    type: 'Negative',
    priority: 'P2',
    preconditions: 'Validation endpoint reachable.',
    steps: [
      'Input username "qa user!@#" into validation payload.',
      'Execute POST /api/records/validate.',
    ],
    expectedResult: 'HTTP 422 Unprocessable Entity with ERR_USERNAME_FORMAT.',
    actualResult: 'HTTP 422 returned with clear regex violation message.',
    status: 'Passed',
    notes: 'Matches /^[a-zA-Z0-9_-]{3,24}$/.',
    lastExecutedAt: '2026-12-08T04:15:00.000Z',
    executionDurationMs: 6,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'qa user!@#',
      email: 'bad.user@krazypulse.dev',
      ageOrQuantity: 4,
      amount: 25.0,
      promoCode: '',
    },
    expectedHttpStatus: 422,
  },
  {
    id: 'TC-VAL-001',
    title: 'Reject empty required fields with 400 Bad Request',
    module: 'Form Validation',
    type: 'Negative',
    priority: 'P1',
    preconditions: 'Empty strings or omitted required keys.',
    steps: [
      'Clear username and email fields.',
      'Submit POST /api/records/validate.',
    ],
    expectedResult: 'HTTP 400 Bad Request with ERR_MISSING_REQUIRED listing missing fields.',
    actualResult: 'HTTP 400 returned listing username, email, ageOrQuantity, amount.',
    status: 'Passed',
    notes: 'Verified structured fieldErrors array.',
    lastExecutedAt: '2026-12-08T04:18:00.000Z',
    executionDurationMs: 5,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: '',
      email: '',
      ageOrQuantity: '',
      amount: '',
      promoCode: '',
    },
    expectedHttpStatus: 400,
  },
  {
    id: 'TC-VAL-002',
    title: 'Reject malformed email missing top-level domain (user@domain)',
    module: 'Form Validation',
    type: 'Negative',
    priority: 'P1',
    preconditions: 'Client and server validation rules active.',
    steps: [
      'Provide email "qa.tester@internal" without TLD.',
      'Submit POST /api/records/validate.',
    ],
    expectedResult: 'HTTP 422 Unprocessable Entity with ERR_INVALID_EMAIL.',
    actualResult: 'Server returned 422, awaiting legacy form sync check (see BUG-102).',
    status: 'Failed',
    notes: 'Linked to BUG-102: UI hint needs explicit TLD example.',
    lastExecutedAt: '2026-12-08T04:20:00.000Z',
    executionDurationMs: 8,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'qa_tester_01',
      email: 'qa.tester@internal',
      ageOrQuantity: 2,
      amount: 19.99,
      promoCode: '',
    },
    expectedHttpStatus: 422,
  },
  {
    id: 'TC-VAL-003',
    title: 'Validate optional promo code uppercase alphanumeric pattern (4-12 chars)',
    module: 'Form Validation',
    type: 'Functional',
    priority: 'P3',
    preconditions: 'Promo code is optional; non-empty strings must match /^[A-Z0-9]{4,12}$/.',
    steps: [
      'Submit valid payload with promoCode "SAVE20".',
      'Submit payload with invalid promoCode "save-20!".',
    ],
    expectedResult: '"SAVE20" passes 200 OK; "save-20!" fails 422 ERR_PROMO_FORMAT.',
    actualResult: 'Not yet executed in current cycle.',
    status: 'Untested',
    notes: '',
    lastExecutedAt: null,
    executionDurationMs: null,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'promo_tester',
      email: 'promo@krazypulse.dev',
      ageOrQuantity: 3,
      amount: 50.0,
      promoCode: 'save-20!',
    },
    expectedHttpStatus: 422,
  },
  {
    id: 'TC-VAL-004',
    title: 'Username maximum boundary (24 characters allowed, 25 rejected)',
    module: 'Form Validation',
    type: 'Boundary',
    priority: 'P2',
    preconditions: 'Validation service available.',
    steps: [
      'Validate 24-char username "abcdefghijklmnopqrstuvwx".',
      'Validate 25-char username "abcdefghijklmnopqrstuvwxy".',
    ],
    expectedResult: '24 chars returns 200 OK; 25 chars returns 422 Unprocessable Entity.',
    actualResult: '24 chars accepted, 25 chars rejected with ERR_USERNAME_FORMAT.',
    status: 'Passed',
    notes: 'Upper boundary verified.',
    lastExecutedAt: '2026-12-08T04:22:00.000Z',
    executionDurationMs: 7,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'abcdefghijklmnopqrstuvwx',
      email: 'max24@krazypulse.dev',
      ageOrQuantity: 10,
      amount: 100.0,
      promoCode: 'QA2026',
    },
    expectedHttpStatus: 200,
  },
  {
    id: 'TC-ORD-001',
    title: 'Quantity / Age lower boundary accepts 1 and rejects 0 or -1',
    module: 'Order & Checkout Rules',
    type: 'Boundary',
    priority: 'P1',
    preconditions: 'Allowed integer range is [1, 100].',
    steps: [
      'Submit ageOrQuantity = 0 to POST /api/records/validate.',
      'Submit ageOrQuantity = 1 to POST /api/records/validate.',
    ],
    expectedResult: '0 returns 422 ERR_BOUNDARY_RANGE; 1 returns 200 OK.',
    actualResult: '0 rejected with 422; 1 accepted with 200 OK.',
    status: 'Passed',
    notes: 'Lower boundary intact.',
    lastExecutedAt: '2026-12-08T04:25:00.000Z',
    executionDurationMs: 6,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'qty_lower_test',
      email: 'qty.low@krazypulse.dev',
      ageOrQuantity: 0,
      amount: 10.0,
      promoCode: '',
    },
    expectedHttpStatus: 422,
  },
  {
    id: 'TC-ORD-002',
    title: 'Quantity / Age upper boundary accepts 100 and rejects 101',
    module: 'Order & Checkout Rules',
    type: 'Boundary',
    priority: 'P1',
    preconditions: 'Allowed integer range is [1, 100].',
    steps: [
      'Submit ageOrQuantity = 100 (max valid).',
      'Submit ageOrQuantity = 101 (off-by-one overflow).',
    ],
    expectedResult: '100 returns 200 OK; 101 returns 422 ERR_BOUNDARY_RANGE.',
    actualResult: 'Flagged for regression verification against BUG-101.',
    status: 'Failed',
    notes: 'Historical off-by-one regression check (BUG-101).',
    lastExecutedAt: '2026-12-08T04:27:00.000Z',
    executionDurationMs: 11,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'qty_upper_test',
      email: 'qty.high@krazypulse.dev',
      ageOrQuantity: 101,
      amount: 100.0,
      promoCode: '',
    },
    expectedHttpStatus: 422,
  },
  {
    id: 'TC-ORD-003',
    title: 'Amount decimal precision rejects 3 decimal places (12.345)',
    module: 'Order & Checkout Rules',
    type: 'Negative',
    priority: 'P2',
    preconditions: 'Currency amount supports max 2 decimal places in [0.01, 9999.99].',
    steps: [
      'Submit amount = 12.345 to POST /api/records/validate.',
      'Inspect error code and fieldErrors.',
    ],
    expectedResult: 'HTTP 422 Unprocessable Entity with ERR_AMOUNT_PRECISION.',
    actualResult: 'Pending verification in staging currency parser.',
    status: 'Blocked',
    notes: 'Blocked pending rounding spec sign-off (BUG-105).',
    lastExecutedAt: '2026-12-08T04:29:00.000Z',
    executionDurationMs: 4,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'precision_user',
      email: 'precision@krazypulse.dev',
      ageOrQuantity: 2,
      amount: 12.345,
      promoCode: '',
    },
    expectedHttpStatus: 422,
  },
  {
    id: 'TC-ORD-004',
    title: 'Amount minimum & maximum boundary (0.01 and 9999.99 accepted)',
    module: 'Order & Checkout Rules',
    type: 'Boundary',
    priority: 'P2',
    preconditions: 'Valid username, email, and quantity.',
    steps: [
      'Submit amount = 0.01 to POST /api/records/validate.',
      'Submit amount = 9999.99 to POST /api/records/validate.',
    ],
    expectedResult: 'Both minimum (0.01) and maximum (9999.99) return 200 OK.',
    actualResult: 'Not yet executed in current cycle.',
    status: 'Untested',
    notes: '',
    lastExecutedAt: null,
    executionDurationMs: null,
    endpointTarget: 'POST /api/records/validate',
    samplePayload: {
      username: 'amount_bound_user',
      email: 'amount.bound@krazypulse.dev',
      ageOrQuantity: 1,
      amount: 9999.99,
      promoCode: 'MAXLIMIT',
    },
    expectedHttpStatus: 200,
  },
  {
    id: 'TC-LKP-001',
    title: 'Fetch existing record by ID returns 200 OK with full payload',
    module: 'Record Lookup',
    type: 'Functional',
    priority: 'P1',
    preconditions: 'Record REC-1001 exists in store.',
    steps: [
      'Send GET /api/records/REC-1001.',
      'Verify response schema and field values.',
    ],
    expectedResult: 'HTTP 200 OK with record object matching REC-1001.',
    actualResult: 'HTTP 200 OK returned in 3ms.',
    status: 'Passed',
    notes: 'Confirmed schema consistency.',
    lastExecutedAt: '2026-12-08T04:31:00.000Z',
    executionDurationMs: 3,
    endpointTarget: 'GET /api/records/REC-1001',
    expectedHttpStatus: 200,
  },
  {
    id: 'TC-LKP-002',
    title: 'Fetch non-existent record ID returns 404 Not Found',
    module: 'Record Lookup',
    type: 'Negative',
    priority: 'P1',
    preconditions: 'Record REC-9999 does not exist.',
    steps: [
      'Send GET /api/records/REC-9999.',
      'Verify 404 status and ERR_RECORD_NOT_FOUND code.',
    ],
    expectedResult: 'HTTP 404 Not Found with structured error payload.',
    actualResult: 'HTTP 404 Not Found returned cleanly.',
    status: 'Passed',
    notes: '',
    lastExecutedAt: '2026-12-08T04:33:00.000Z',
    executionDurationMs: 4,
    endpointTarget: 'GET /api/records/REC-9999',
    expectedHttpStatus: 404,
  },
  {
    id: 'TC-LKP-003',
    title: 'Filter records list by status query parameter',
    module: 'Record Lookup',
    type: 'Functional',
    priority: 'P2',
    preconditions: 'Store has Verified, Active, and Pending records.',
    steps: [
      'Send GET /api/records?status=Verified.',
      'Verify all returned records have status === "Verified".',
    ],
    expectedResult: 'HTTP 200 OK containing only Verified records.',
    actualResult: 'Not yet executed in current cycle.',
    status: 'Untested',
    notes: '',
    lastExecutedAt: null,
    executionDurationMs: null,
    endpointTarget: 'GET /api/records?status=Verified',
    expectedHttpStatus: 200,
  },
  {
    id: 'TC-LKP-004',
    title: 'Search records with empty result returns 200 OK and empty array',
    module: 'Record Lookup',
    type: 'Boundary',
    priority: 'P3',
    preconditions: 'No record matches query string "nonexistent_qa_xyz".',
    steps: [
      'Send GET /api/records?search=nonexistent_qa_xyz.',
      'Assert 200 OK and records.length === 0.',
    ],
    expectedResult: 'HTTP 200 OK with empty records array and total: 0.',
    actualResult: 'Passed in API contract check.',
    status: 'Passed',
    notes: '',
    lastExecutedAt: '2026-12-08T04:35:00.000Z',
    executionDurationMs: 4,
    endpointTarget: 'GET /api/records?search=nonexistent_qa_xyz',
    expectedHttpStatus: 200,
  },
];

const INITIAL_DEFECTS: Defect[] = [
  {
    id: 'BUG-101',
    title: 'Off-by-one boundary acceptance on max quantity (101 accepted in legacy client)',
    severity: 'Critical',
    priority: 'P1',
    module: 'Order & Checkout Rules',
    stepsToReproduce:
      '1. Open Order & Checkout form.\n2. Enter ageOrQuantity = 101.\n3. Submit form before server validation.',
    expectedResult: 'Quantity 101 should be rejected with 422 ERR_BOUNDARY_RANGE (max 100).',
    actualResult: 'Legacy client check used <= 101 instead of <= 100 before server guard caught it.',
    status: 'In Progress',
    reportedBy: 'Elena Vance (Lead SDET)',
    createdAt: '2026-12-05T10:15:00.000Z',
    updatedAt: '2026-12-07T14:20:00.000Z',
  },
  {
    id: 'BUG-102',
    title: 'Missing explicit 422 field error hint on malformed email without TLD',
    severity: 'Major',
    priority: 'P2',
    module: 'Form Validation',
    stepsToReproduce:
      '1. Navigate to Boundary Sandbox.\n2. Enter email "qa.tester@internal" (no TLD).\n3. Click Validate Payload.',
    expectedResult: 'Inline field diagnostic specifies missing top-level domain (.com, .dev) alongside 422 ERR_INVALID_EMAIL.',
    actualResult: 'Generic invalid format banner rendered without pointing to missing TLD segment.',
    status: 'Open',
    reportedBy: 'Marcus Chen (QA Engineer)',
    createdAt: '2026-12-06T08:45:00.000Z',
    updatedAt: '2026-12-06T08:45:00.000Z',
  },
  {
    id: 'BUG-103',
    title: 'Rapid double-click on Create Record triggers duplicate 409 Conflict race',
    severity: 'Major',
    priority: 'P1',
    module: 'User Registration',
    stepsToReproduce:
      '1. Fill valid registration payload.\n2. Double-click "Create Record (POST)" within 150ms.\n3. Observe network tab.',
    expectedResult: 'Submit button enters pending disabled state on first click, preventing duplicate request.',
    actualResult: 'Second request fires concurrently and returns 409 Conflict ERR_DUPLICATE_RECORD.',
    status: 'Resolved',
    reportedBy: 'Priya Nair (Automation Eng)',
    createdAt: '2026-12-04T13:10:00.000Z',
    updatedAt: '2026-12-08T02:00:00.000Z',
  },
  {
    id: 'BUG-104',
    title: 'Promo code search filter treats lowercase query as case-sensitive miss',
    severity: 'Minor',
    priority: 'P3',
    module: 'Record Lookup',
    stepsToReproduce:
      '1. Seed record with promoCode "QA2026".\n2. Call GET /api/records?search=qa2026.',
    expectedResult: 'Case-insensitive search matches REC-1001.',
    actualResult: 'Exact match failed when promo query was lowercase in earlier build.',
    status: 'Closed',
    reportedBy: 'Lucas Meyer (QA Analyst)',
    createdAt: '2026-12-03T17:00:00.000Z',
    updatedAt: '2026-12-05T09:30:00.000Z',
  },
  {
    id: 'BUG-105',
    title: 'Amount sub-cent precision 0.004 rounds silently instead of raising 422',
    severity: 'Minor',
    priority: 'P2',
    module: 'Order & Checkout Rules',
    stepsToReproduce:
      '1. Submit amount = 0.004 to POST /api/records/validate.\n2. Inspect precision error response.',
    expectedResult: 'Server rejects >2 decimal places with 422 ERR_AMOUNT_PRECISION.',
    actualResult: 'Finance spec team reviewing whether to truncate or reject with 422.',
    status: 'Open',
    reportedBy: 'Elena Vance (Lead SDET)',
    createdAt: '2026-12-07T11:20:00.000Z',
    updatedAt: '2026-12-07T11:20:00.000Z',
  },
];

const USERNAME_REGEX = /^[a-zA-Z0-9_-]{3,24}$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PROMO_REGEX = /^[A-Z0-9]{4,12}$/;

class QaStore {
  private records: TestRecord[] = structuredClone(INITIAL_RECORDS);
  private testCases: TestCase[] = structuredClone(INITIAL_TEST_CASES);
  private defects: Defect[] = structuredClone(INITIAL_DEFECTS);
  private apiSamples: ApiMetricSample[] = [
    { method: 'GET', path: '/api/health', status: 200, latencyMs: 2, timestamp: '2026-12-08T04:40:00.000Z' },
    { method: 'GET', path: '/api/records', status: 200, latencyMs: 5, timestamp: '2026-12-08T04:41:00.000Z' },
    { method: 'POST', path: '/api/records/validate', status: 200, latencyMs: 6, timestamp: '2026-12-08T04:42:00.000Z' },
    { method: 'POST', path: '/api/records/validate', status: 422, latencyMs: 4, timestamp: '2026-12-08T04:43:00.000Z' },
  ];
  private startedAt = Date.now();
  private nextRecordSeq = 1005;
  private nextBugSeq = 106;

  recordApiSample(sample: ApiMetricSample): void {
    this.apiSamples.push(sample);
    if (this.apiSamples.length > 100) {
      this.apiSamples.shift();
    }
  }

  getUptimeSeconds(): number {
    return Math.floor((Date.now() - this.startedAt) / 1000);
  }

  listRecords(filters?: { search?: string; status?: string; promoCode?: string }): TestRecord[] {
    let result = [...this.records];
    if (filters?.status && filters.status !== 'All') {
      result = result.filter((r) => r.status.toLowerCase() === filters.status!.toLowerCase());
    }
    if (filters?.promoCode) {
      const target = filters.promoCode.trim().toLowerCase();
      result = result.filter((r) => (r.promoCode ?? '').toLowerCase() === target);
    }
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      result = result.filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.username.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          (r.promoCode ?? '').toLowerCase().includes(q),
      );
    }
    return result;
  }

  getRecordById(id: string): TestRecord | undefined {
    return this.records.find((r) => r.id.toLowerCase() === id.trim().toLowerCase());
  }

  validatePayload(rawBody: unknown): ValidationResponse {
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return {
        valid: false,
        status: 400,
        error: 'VALIDATION_BAD_REQUEST',
        code: 'ERR_INVALID_JSON_OBJECT',
        message: 'Request body must be a JSON object.',
        fieldErrors: [
          {
            field: 'body',
            code: 'ERR_INVALID_JSON_OBJECT',
            message: 'Expected a JSON object payload.',
            rule: 'type === object',
            received: typeof rawBody,
          },
        ],
        checksPassed: [],
      };
    }

    const body = rawBody as Record<string, unknown>;
    const missingErrors: FieldValidationError[] = [];
    const ruleErrors: FieldValidationError[] = [];
    const checksPassed: string[] = [];

    const rawUsername = body.username;
    const rawEmail = body.email;
    const rawQty = body.ageOrQuantity;
    const rawAmount = body.amount;
    const rawPromo = body.promoCode;

    // 1. Check required presence (400 Bad Request if missing)
    const isEmptyValue = (v: unknown): boolean =>
      v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

    if (isEmptyValue(rawUsername)) {
      missingErrors.push({
        field: 'username',
        code: 'ERR_MISSING_REQUIRED',
        message: 'Username is required.',
        rule: 'required, 3-24 chars [a-zA-Z0-9_-]',
        received: rawUsername ?? null,
      });
    }
    if (isEmptyValue(rawEmail)) {
      missingErrors.push({
        field: 'email',
        code: 'ERR_MISSING_REQUIRED',
        message: 'Email address is required.',
        rule: 'required, valid RFC email with TLD',
        received: rawEmail ?? null,
      });
    }
    if (isEmptyValue(rawQty)) {
      missingErrors.push({
        field: 'ageOrQuantity',
        code: 'ERR_MISSING_REQUIRED',
        message: 'Age / Quantity is required.',
        rule: 'required integer in [1, 100]',
        received: rawQty ?? null,
      });
    }
    if (isEmptyValue(rawAmount)) {
      missingErrors.push({
        field: 'amount',
        code: 'ERR_MISSING_REQUIRED',
        message: 'Amount is required.',
        rule: 'required decimal in [0.01, 9999.99]',
        received: rawAmount ?? null,
      });
    }

    if (missingErrors.length > 0) {
      return {
        valid: false,
        status: 400,
        error: 'VALIDATION_BAD_REQUEST',
        code: 'ERR_MISSING_REQUIRED',
        message: `Missing ${missingErrors.length} required field(s).`,
        fieldErrors: missingErrors,
        checksPassed: [],
      };
    }

    // 2. Format & boundary validation (422 Unprocessable Entity)
    const username = typeof rawUsername === 'string' ? rawUsername.trim() : String(rawUsername);
    if (!USERNAME_REGEX.test(username)) {
      ruleErrors.push({
        field: 'username',
        code: username.length < 3 || username.length > 24 ? 'ERR_USERNAME_LENGTH' : 'ERR_USERNAME_FORMAT',
        message: 'Username must be 3-24 characters using only letters, numbers, underscores, or hyphens.',
        rule: '/^[a-zA-Z0-9_-]{3,24}$/',
        received: rawUsername,
      });
    } else {
      checksPassed.push('username: format & length [3..24]');
    }

    const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : String(rawEmail);
    if (!EMAIL_REGEX.test(email)) {
      ruleErrors.push({
        field: 'email',
        code: 'ERR_INVALID_EMAIL',
        message: 'Email must include a valid domain and top-level domain (e.g., user@domain.com).',
        rule: '/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$/',
        received: rawEmail,
      });
    } else {
      checksPassed.push('email: RFC format & TLD');
    }

    const parsedQty = typeof rawQty === 'number' ? rawQty : Number(rawQty);
    if (!Number.isFinite(parsedQty) || !Number.isInteger(parsedQty) || parsedQty < 1 || parsedQty > 100) {
      ruleErrors.push({
        field: 'ageOrQuantity',
        code: 'ERR_BOUNDARY_RANGE',
        message: 'Age / Quantity must be a whole integer between 1 and 100 inclusive.',
        rule: 'integer in [1, 100]',
        received: rawQty,
      });
    } else {
      checksPassed.push('ageOrQuantity: integer boundary [1..100]');
    }

    const parsedAmount = typeof rawAmount === 'number' ? rawAmount : Number(rawAmount);
    const amountStr = String(rawAmount).trim();
    const decimalPart = amountStr.includes('.') ? amountStr.split('.')[1] : '';
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0.01 || parsedAmount > 9999.99) {
      ruleErrors.push({
        field: 'amount',
        code: 'ERR_AMOUNT_RANGE',
        message: 'Amount must be between 0.01 and 9999.99 inclusive.',
        rule: 'number in [0.01, 9999.99]',
        received: rawAmount,
      });
    } else if (decimalPart.length > 2) {
      ruleErrors.push({
        field: 'amount',
        code: 'ERR_AMOUNT_PRECISION',
        message: 'Amount cannot exceed 2 decimal places.',
        rule: 'max 2 decimal places',
        received: rawAmount,
      });
    } else {
      checksPassed.push('amount: range [0.01..9999.99] & 2dp precision');
    }

    let normalizedPromo: string | null = null;
    if (!isEmptyValue(rawPromo)) {
      const promo = typeof rawPromo === 'string' ? rawPromo.trim() : String(rawPromo);
      if (!PROMO_REGEX.test(promo)) {
        ruleErrors.push({
          field: 'promoCode',
          code: 'ERR_PROMO_FORMAT',
          message: 'Promo code must be 4-12 uppercase alphanumeric characters (e.g., SAVE20).',
          rule: '/^[A-Z0-9]{4,12}$/',
          received: rawPromo,
        });
      } else {
        normalizedPromo = promo;
        checksPassed.push('promoCode: uppercase alphanumeric [4..12]');
      }
    } else {
      checksPassed.push('promoCode: optional empty');
    }

    if (ruleErrors.length > 0) {
      return {
        valid: false,
        status: 422,
        error: 'UNPROCESSABLE_ENTITY',
        code: 'ERR_VALIDATION_FAILED',
        message: `Validation failed on ${ruleErrors.length} field(s).`,
        fieldErrors: ruleErrors,
        checksPassed,
      };
    }

    const duplicate = this.findDuplicate(username, email);

    return {
      valid: true,
      status: 200,
      message: duplicate
        ? 'All field rules passed, but a duplicate record exists (POST /api/records will return 409 Conflict).'
        : 'All validation and boundary checks passed.',
      fieldErrors: [],
      checksPassed,
      duplicateConflict: duplicate,
      normalized: {
        username,
        email,
        ageOrQuantity: parsedQty,
        amount: Number(parsedAmount.toFixed(2)),
        promoCode: normalizedPromo,
      },
    };
  }

  private findDuplicate(username: string, email: string, customId?: string): { field: string; existingId: string } | null {
    if (customId) {
      const idMatch = this.records.find((r) => r.id.toLowerCase() === customId.trim().toLowerCase());
      if (idMatch) {
        return { field: 'id', existingId: idMatch.id };
      }
    }
    const emailMatch = this.records.find((r) => r.email.toLowerCase() === email.toLowerCase());
    if (emailMatch) {
      return { field: 'email', existingId: emailMatch.id };
    }
    const userMatch = this.records.find((r) => r.username.toLowerCase() === username.toLowerCase());
    if (userMatch) {
      return { field: 'username', existingId: userMatch.id };
    }
    return null;
  }

  createRecord(rawBody: unknown): { status: number; body: Record<string, unknown> } {
    const validation = this.validatePayload(rawBody);
    if (!validation.valid || !validation.normalized) {
      return {
        status: validation.status,
        body: validation as unknown as Record<string, unknown>,
      };
    }

    const bodyObj = rawBody as Record<string, unknown>;
    const customId = typeof bodyObj.id === 'string' && bodyObj.id.trim() ? bodyObj.id.trim() : undefined;
    const duplicate = this.findDuplicate(validation.normalized.username, validation.normalized.email, customId);

    if (duplicate) {
      return {
        status: 409,
        body: {
          error: 'CONFLICT',
          code: 'ERR_DUPLICATE_RECORD',
          message: `Duplicate record conflict on '${duplicate.field}' (matches ${duplicate.existingId}).`,
          conflictField: duplicate.field,
          existingId: duplicate.existingId,
        },
      };
    }

    const newRecord: TestRecord = {
      id: customId ?? `REC-${this.nextRecordSeq++}`,
      username: validation.normalized.username,
      email: validation.normalized.email,
      ageOrQuantity: validation.normalized.ageOrQuantity,
      amount: validation.normalized.amount,
      promoCode: validation.normalized.promoCode,
      status: 'Active',
      createdAt: new Date().toISOString(),
    };

    this.records.unshift(newRecord);
    return {
      status: 201,
      body: {
        message: 'Record created successfully.',
        record: newRecord,
      },
    };
  }

  deleteRecord(id: string): boolean {
    const idx = this.records.findIndex((r) => r.id.toLowerCase() === id.trim().toLowerCase());
    if (idx === -1) return false;
    this.records.splice(idx, 1);
    return true;
  }

  listTestCases(filters?: { module?: string; type?: string }): TestCase[] {
    let result = [...this.testCases];
    if (filters?.module && filters.module !== 'All') {
      result = result.filter((tc) => tc.module === filters.module);
    }
    if (filters?.type && filters.type !== 'All') {
      result = result.filter((tc) => tc.type === filters.type);
    }
    return result;
  }

  updateTestCase(
    id: string,
    patch: { status?: TestStatus; notes?: string; actualResult?: string },
  ): TestCase | null {
    const tc = this.testCases.find((item) => item.id === id);
    if (!tc) return null;

    if (patch.status) {
      tc.status = patch.status;
      tc.lastExecutedAt = new Date().toISOString();
      if (tc.executionDurationMs === null) {
        tc.executionDurationMs = 5;
      }
    }
    if (typeof patch.notes === 'string') {
      tc.notes = patch.notes;
    }
    if (typeof patch.actualResult === 'string') {
      tc.actualResult = patch.actualResult;
    }
    return tc;
  }

  executeTestCase(id: string): TestCase | null {
    const tc = this.testCases.find((item) => item.id === id);
    if (!tc) return null;

    const start = performance.now();
    let observedStatus = 200;
    let observedSummary = '';

    if (tc.endpointTarget.startsWith('POST /api/records/validate')) {
      const res = this.validatePayload(tc.samplePayload ?? {});
      observedStatus = res.status;
      observedSummary = `HTTP ${res.status}: ${res.message}`;
    } else if (tc.endpointTarget.startsWith('POST /api/records')) {
      const payload = tc.samplePayload ? { ...tc.samplePayload } : {};
      // For TC-REG-001 smoke run, make username/email unique if already run once
      if (tc.id === 'TC-REG-001') {
        const suffix = Date.now().toString().slice(-5);
        payload.username = `smoke_${suffix}`;
        payload.email = `smoke.${suffix}@krazypulse.dev`;
      }
      const res = this.createRecord(payload);
      observedStatus = res.status;
      observedSummary = `HTTP ${res.status}: ${String(res.body.message ?? 'Completed')}`;
    } else if (tc.endpointTarget.startsWith('GET /api/records?')) {
      const queryStr = tc.endpointTarget.split('?')[1] ?? '';
      const params = new URLSearchParams(queryStr);
      const list = this.listRecords({
        status: params.get('status') ?? undefined,
        search: params.get('search') ?? undefined,
      });
      observedStatus = 200;
      observedSummary = `HTTP 200: Returned ${list.length} matching record(s).`;
    } else if (tc.endpointTarget.startsWith('GET /api/records/')) {
      const recId = tc.endpointTarget.replace('GET /api/records/', '');
      const rec = this.getRecordById(recId);
      observedStatus = rec ? 200 : 404;
      observedSummary = rec
        ? `HTTP 200: Found ${rec.id} (${rec.username}).`
        : `HTTP 404: Record ${recId} not found.`;
    }

    const elapsed = Math.max(1, Math.round(performance.now() - start));
    tc.executionDurationMs = elapsed;
    tc.lastExecutedAt = new Date().toISOString();
    tc.actualResult = observedSummary;
    tc.status = observedStatus === tc.expectedHttpStatus ? 'Passed' : 'Failed';

    return tc;
  }

  runBatchTestCases(ids?: string[]): TestCase[] {
    const targets = ids && ids.length > 0 ? this.testCases.filter((tc) => ids.includes(tc.id)) : this.testCases;
    const updated: TestCase[] = [];
    for (const tc of targets) {
      const result = this.executeTestCase(tc.id);
      if (result) updated.push(result);
    }
    return updated;
  }

  resetTestCases(): TestCase[] {
    this.testCases = structuredClone(INITIAL_TEST_CASES);
    return this.testCases;
  }

  listDefects(filters?: { severity?: string; status?: string; module?: string }): Defect[] {
    let result = [...this.defects];
    if (filters?.severity && filters.severity !== 'All') {
      result = result.filter((d) => d.severity === filters.severity);
    }
    if (filters?.status && filters.status !== 'All') {
      result = result.filter((d) => d.status === filters.status);
    }
    if (filters?.module && filters.module !== 'All') {
      result = result.filter((d) => d.module === filters.module);
    }
    return result;
  }

  createDefect(input: {
    title: string;
    severity: BugSeverity;
    priority: BugPriority;
    module: TestModule;
    stepsToReproduce: string;
    expectedResult: string;
    actualResult: string;
    reportedBy?: string;
  }): Defect {
    const now = new Date().toISOString();
    const newBug: Defect = {
      id: `BUG-${this.nextBugSeq++}`,
      title: input.title.trim(),
      severity: input.severity,
      priority: input.priority,
      module: input.module,
      stepsToReproduce: input.stepsToReproduce.trim(),
      expectedResult: input.expectedResult.trim(),
      actualResult: input.actualResult.trim(),
      status: 'Open',
      reportedBy: input.reportedBy?.trim() || 'QA Engineer',
      createdAt: now,
      updatedAt: now,
    };
    this.defects.unshift(newBug);
    return newBug;
  }

  updateDefect(
    id: string,
    patch: Partial<Pick<Defect, 'title' | 'severity' | 'priority' | 'status' | 'stepsToReproduce' | 'expectedResult' | 'actualResult'>>,
  ): Defect | null {
    const bug = this.defects.find((d) => d.id.toLowerCase() === id.trim().toLowerCase());
    if (!bug) return null;

    if (typeof patch.title === 'string' && patch.title.trim()) bug.title = patch.title.trim();
    if (patch.severity) bug.severity = patch.severity;
    if (patch.priority) bug.priority = patch.priority;
    if (patch.status) bug.status = patch.status;
    if (typeof patch.stepsToReproduce === 'string') bug.stepsToReproduce = patch.stepsToReproduce.trim();
    if (typeof patch.expectedResult === 'string') bug.expectedResult = patch.expectedResult.trim();
    if (typeof patch.actualResult === 'string') bug.actualResult = patch.actualResult.trim();
    bug.updatedAt = new Date().toISOString();
    return bug;
  }

  deleteDefect(id: string): boolean {
    const idx = this.defects.findIndex((d) => d.id.toLowerCase() === id.trim().toLowerCase());
    if (idx === -1) return false;
    this.defects.splice(idx, 1);
    return true;
  }

  getMetrics(): QaMetricsSummary {
    const totalTestCases = this.testCases.length;
    const passedCount = this.testCases.filter((t) => t.status === 'Passed').length;
    const failedCount = this.testCases.filter((t) => t.status === 'Failed').length;
    const blockedCount = this.testCases.filter((t) => t.status === 'Blocked').length;
    const untestedCount = this.testCases.filter((t) => t.status === 'Untested').length;
    const executedTestCases = totalTestCases - untestedCount;
    const passRatePercent =
      executedTestCases > 0 ? Math.round((passedCount / executedTestCases) * 1000) / 10 : 0;
    const completionPercent =
      totalTestCases > 0 ? Math.round((executedTestCases / totalTestCases) * 1000) / 10 : 0;

    const openDefects = this.defects.filter((d) => d.status === 'Open' || d.status === 'In Progress');
    const openDefectsBySeverity: Record<BugSeverity, number> = {
      Critical: openDefects.filter((d) => d.severity === 'Critical').length,
      Major: openDefects.filter((d) => d.severity === 'Major').length,
      Minor: openDefects.filter((d) => d.severity === 'Minor').length,
      Trivial: openDefects.filter((d) => d.severity === 'Trivial').length,
    };

    const avgApiLatencyMs =
      this.apiSamples.length > 0
        ? Math.round(
            (this.apiSamples.reduce((acc, s) => acc + s.latencyMs, 0) / this.apiSamples.length) * 10,
          ) / 10
        : 0;

    return {
      totalTestCases,
      executedTestCases,
      passedCount,
      failedCount,
      blockedCount,
      untestedCount,
      passRatePercent,
      completionPercent,
      totalDefects: this.defects.length,
      openDefectsBySeverity,
      avgApiLatencyMs,
      recentApiSamples: [...this.apiSamples].slice(-12).reverse(),
      totalRecords: this.records.length,
    };
  }
}

export const qaStore = new QaStore();
