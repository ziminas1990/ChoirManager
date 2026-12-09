# EPIC-002: Migrate deposits to a transaction journal

## Background

Deposits and membership fees depend on a Google spreadsheet; the legacy transaction history records observed changes and may be incomplete. Replace this with a journal using SystemId. Membership fees are withdrawals with month and year metadata. Store operations in Firestore and duplicate them in local CSV. Administrators add operations through an AI assistant with explicit approval. The spreadsheet is the source of truth for migration.

## Steps

1. [Define operations and deposit calculations](../closed/TASK-033.md).
2. [Store operations in Firestore and CSV](../TASK-034.md). Depends on step 1.
3. [Add operations through administrator approval](../TASK-035.md). Depends on steps 1 and 2.
4. [Export legacy data](../TASK-036.md) after the new operation capability exists.
5. [Reconstruct history with Codex](../TASK-037.md). Depends on step 4.
6. [Validate and load the migration](../TASK-038.md). Depends on steps 2, 4 and 5.
7. [Switch deposit consumers to the journal](../TASK-039.md). Depends on the preceding steps and a verified migration.
