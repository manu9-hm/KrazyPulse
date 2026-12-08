export type TestModule =
  | 'User Registration'
  | 'Form Validation'
  | 'Order & Checkout Rules'
  | 'Record Lookup';

export type TestType = 'Functional' | 'Boundary' | 'Negative';

export type TestStatus = 'Passed' | 'Failed' | 'Blocked' | 'Untested';

export interface TestCase {
  id: string;
  title: string;
  module: TestModule;
  type: TestType;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  preconditions: string;
  steps: string[];
  expectedResult: string;
  actualResult: string;
  status: TestStatus;
  notes: string;
  lastExecutedAt: string | null;
  executionDurationMs: number | null;
  endpointTarget: string;
  samplePayload?: Record<string, unknown>;
  expectedHttpStatus: number;
}

export type BugSeverity = 'Critical' | 'Major' | 'Minor' | 'Trivial';
export type BugPriority = 'P1' | 'P2' | 'P3' | 'P4';
export type BugStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export interface Defect {
  id: string;
  title: string;
  severity: BugSeverity;
  priority: BugPriority;
  module: TestModule;
  stepsToReproduce: string;
  expectedResult: string;
  actualResult: string;
  status: BugStatus;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestRecord {
  id: string;
  username: string;
  email: string;
  ageOrQuantity: number;
  amount: number;
  promoCode: string | null;
  status: 'Active' | 'Pending' | 'Verified';
  createdAt: string;
}

export interface FieldValidationError {
  field: string;
  code: string;
  message: string;
  rule: string;
  received: unknown;
}

export interface ValidationResponse {
  valid: boolean;
  status: number;
  error?: string;
  code?: string;
  message: string;
  fieldErrors: FieldValidationError[];
  checksPassed: string[];
  duplicateConflict?: {
    field: string;
    existingId: string;
  } | null;
  normalized?: {
    username: string;
    email: string;
    ageOrQuantity: number;
    amount: number;
    promoCode: string | null;
  };
}

export interface ApiMetricSample {
  method: string;
  path: string;
  status: number;
  latencyMs: number;
  timestamp: string;
}

export interface QaMetricsSummary {
  totalTestCases: number;
  executedTestCases: number;
  passedCount: number;
  failedCount: number;
  blockedCount: number;
  untestedCount: number;
  passRatePercent: number;
  completionPercent: number;
  totalDefects: number;
  openDefectsBySeverity: Record<BugSeverity, number>;
  avgApiLatencyMs: number;
  recentApiSamples: ApiMetricSample[];
  totalRecords: number;
}
