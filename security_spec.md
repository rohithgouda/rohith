# ExamPredict AI Security Specification

## 1. Data Invariants
1. **User Isolation**: Every user profile (`/users/{userId}`) and nested exam workspace (`/users/{userId}/exams/{examId}`) belongs strictly to `request.auth.uid == userId`. Cross-user reads, listings, or writes are forbidden.
2. **Master Gate**: Every subcollection record (`summaries`, `questions`, `predictions`, `studyTasks`) requires an existing parent `/users/{userId}/exams/{examId}` document owned by `request.auth.uid`, verified via `get()`.
3. **Immutable Ownership & Creation Time**: `ownerId`, `examId`, `uid`, and `createdAt` can never be modified after document creation.
4. **Server Timestamp Integrity**: `createdAt` on create and `updatedAt` on update must equal `request.time`.
5. **Strict Key & Size Bounds**: Every document enforces exact `hasAll` and `hasOnly` key allowlists and bounded string/array sizes to prevent shadow fields and resource exhaustion.
6. **Verified Email Requirement**: All mutating writes require `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing (Exam)**: Creating `/users/victimUid/exams/exam1` with `ownerId: "victimUid"` while authenticated as `attackerUid`.
2. **Cross-Owner Subcollection Write**: Creating `/users/victimUid/exams/exam1/questions/q1` as `attackerUid`.
3. **Shadow Field Injection**: Creating `/users/uid/exams/exam1` with an extra unlisted key `isAdmin: true` or `bypassQuota: true`.
4. **Spoofed Creation Timestamp**: Creating `/users/uid/exams/exam1` with client-forged `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
5. **Immutable Owner Mutation**: Updating `/users/uid/exams/exam1` to change `ownerId` to another UID.
6. **Orphaned Subcollection Record**: Creating `/users/uid/exams/nonexistentExam/predictions/p1` without an existing parent exam document.
7. **ID Poisoning**: Creating `/users/uid/exams/` with a 500-character or special-character document ID (`../../evil`).
8. **Unverified Email Write**: Attempting a create/update with `email_verified: false`.
9. **Oversized String Exhaustion**: Submitting a `questionText` exceeding 3,000 characters or `examName` exceeding 140 characters.
10. **Invalid Enum Injection**: Creating a prediction with `category: "Guaranteed Leak"` instead of one of the three valid probability categories.
11. **User Collection Scraping**: Executing `list` on `/users` to enumerate user profiles and emails.
12. **Terminal Archive Modification**: Updating an `archived` exam's configuration fields other than unarchiving or deleting.
