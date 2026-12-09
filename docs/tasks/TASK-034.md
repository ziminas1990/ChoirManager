# TASK-034: Store deposit journal operations in Firestore and CSV

## Background

The new journal needs durable storage and a local copy independent of Google Sheets. Its representation is defined by [TASK-033](./closed/TASK-033.md).

## Require

Provide separate Firestore and local CSV storage adapters and a way to maintain both copies. Define and document which copy is authoritative, how write failures are reported, and how an incomplete copy is detected and recovered. Keep persistence behind storage boundaries. This task belongs to [EPIC-002](epics/EPIC-002.md).

## Acceptance

- Operations round-trip through both adapters with SystemId, dates, balances, comments and type-specific metadata intact.
- Operations can be retrieved for a participant in deterministic order.
- A failure in either destination is visible and does not falsely report that both copies were saved.
- The documented recovery process reconciles a missed local copy without duplicate operations.
- Focused checks cover persistence, failures and recovery. Existing deposit behavior continues to use its current storage.
