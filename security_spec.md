# Firestore Security Specification & Invariants

## 1. Data Invariants
1. **Identity Integrity**: Every document in `/users/{userId}` and its subcollections (`workspaces`, `agentTasks`) must strictly belong to the authenticated user where `request.auth.uid == userId`.
2. **No Blanket Reads**: No public reads or client-delegated queries are permitted. List queries on subcollections must explicitly evaluate `request.auth.uid == userId`.
3. **ID Hardening**: All document ID path variables (`userId`, `workspaceId`, `taskId`) must conform to alphanumeric/hyphen/underscore regex and be <= 128 chars.
4. **Strict Schema**: Incoming payloads must match exact data types and size constraints defined in `firebase-blueprint.json`.
5. **System & Terminal States**: Agent tasks reaching `COMPLETED` or `FAILED` cannot be transitioned back to arbitrary states without valid action constraints.

## 2. The "Dirty Dozen" Attack Payloads
1. **ID Poisoning**: Injecting a 2KB string as `workspaceId` during creation.
2. **Identity Spoofing**: Creating a workspace under `/users/user-a/workspaces/ws-1` with payload `{ userId: 'user-b', name: 'Hacked' }`.
3. **Shadow Field Injection**: Adding an unverified field `{ isAdmin: true }` to user profile update.
4. **Unverified Email Access**: Attempting read/write with a token where `email_verified == false`.
5. **PII Blanket Scraping**: Listing all documents in `/users` without ownership.
6. **Value Poisoning**: Passing boolean `true` for string field `name`.
7. **String Exhaustion**: Passing a 1MB string for `description`.
8. **Orphaned Write**: Creating a subcollection document without valid ownership matching the path `userId`.
9. **State Shortcutting**: Modifying a completed agent task directly without matching allowed action keys.
10. **Timestamp Manipulation**: Sending client-spoofed future timestamp for `createdAt`.
11. **Cross-Tenant Scraping**: Authenticated User A attempting `get` on User B's `/users/user-b/agentTasks/task-1`.
12. **Insecure List Query**: Querying subcollection without scoping to authenticated user ID.
