# TASK-038: Validate and load migrated deposit history

## Background

Reconstructed history must match the authoritative spreadsheet snapshot before the bot can rely on it. A matching final balance alone does not prove that reconstructed history is exact.

## Require

Validate and load reviewed migration proposals from [TASK-037](TASK-037.md) into the new journal. Compare resulting balances with the spreadsheet snapshot and report membership status differences for review. Provide a dry run and safe repeat execution. Detect source changes between snapshot and final migration, or ensure changes are stopped during that interval. This task belongs to [EPIC-002](epics/EPIC-002.md).

## Acceptance

- Validation detects invalid SystemIds, metadata and balance sequences.
- Each migrated participant's final balance matches the spreadsheet snapshot; unresolved discrepancies prevent the affected migration from being accepted.
- Membership values and reconstructed status are presented for review, with unresolved differences clearly identified.
- Dry run reports proposed writes and discrepancies without modifying storage.
- Only reviewed proposals are loaded; retrying does not duplicate operations.
- A changed source snapshot blocks final migration until it is reconciled.
- Firestore and the local CSV copy can be reconciled after loading.
