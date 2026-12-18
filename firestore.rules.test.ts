/**
 * Firestore Security Rules Adversarial Verification Suite ("Dirty Dozen")
 * Designed for execution against @firebase/rules-unit-testing when local emulator is active.
 */

export interface DirtyDozenCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Identity Spoofing on Exam Create',
    operation: 'create',
    path: 'users/victim_123/exams/exam_1',
    auth: { uid: 'attacker_999', email: 'a@test.com', email_verified: true },
    payload: { ownerId: 'victim_123', examName: 'GATE CS' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Cross-Owner Subcollection Question Write',
    operation: 'create',
    path: 'users/victim_123/exams/exam_1/questions/q_1',
    auth: { uid: 'attacker_999', email: 'a@test.com', email_verified: true },
    payload: { ownerId: 'attacker_999', examId: 'exam_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Shadow Field Injection on Exam',
    operation: 'create',
    path: 'users/user_1/exams/exam_1',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    payload: { ownerId: 'user_1', examName: 'GATE', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Client-Forged createdAt Timestamp',
    operation: 'create',
    path: 'users/user_1/exams/exam_1',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    payload: { ownerId: 'user_1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Immutable ownerId Mutation on Update',
    operation: 'update',
    path: 'users/user_1/exams/exam_1',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    payload: { ownerId: 'user_2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Orphaned Prediction Without Parent Exam',
    operation: 'create',
    path: 'users/user_1/exams/missing_exam/predictions/pred_1',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    payload: { ownerId: 'user_1', examId: 'missing_exam' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Path Variable ID Poisoning',
    operation: 'create',
    path: 'users/user_1/exams/invalid$id!with*badchars',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    payload: { ownerId: 'user_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Unverified Email Write Attempt',
    operation: 'create',
    path: 'users/user_1/exams/exam_1',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: false },
    payload: { ownerId: 'user_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Oversized String Resource Exhaustion',
    operation: 'create',
    path: 'users/user_1/exams/exam_1/questions/q_1',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    payload: { ownerId: 'user_1', questionText: 'X'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Invalid Prediction Category Enum',
    operation: 'create',
    path: 'users/user_1/exams/exam_1/predictions/p_1',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    payload: { ownerId: 'user_1', category: 'Guaranteed Leak' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Blanket Users Collection List Scraping',
    operation: 'list',
    path: 'users',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Terminal Archived Exam Payload Modification',
    operation: 'update',
    path: 'users/user_1/exams/exam_archived',
    auth: { uid: 'user_1', email: 'u@test.com', email_verified: true },
    payload: { examName: 'Tampered Name' },
    expected: 'PERMISSION_DENIED',
  },
];
