# TASK-036: Export legacy deposit data for migration

## Background

Legacy Firestore transactions are observations of spreadsheet changes and may not contain the full deposit history. The current spreadsheet is the source of truth for migration.

## Require

Provide a read-only export of existing transactions as CSV by participant and a snapshot of current spreadsheet balances and monthly membership values. Include the mapping to SystemId and identify missing or ambiguous mappings. Record the snapshot context needed for later verification. This task belongs to [EPIC-002](epics/EPIC-002.md) and follows the new journal and administrator operation capabilities.

## Acceptance

- All available legacy transactions are exported per participant with their original fields, including type and membership month when present.
- The spreadsheet snapshot includes current balances and membership values.
- Participants map to SystemId or appear in an actionable exceptions report.
- Export does not modify the spreadsheet or legacy transaction storage.
- Exported data and snapshot information support reconstruction and comparison without depending on live source changes.
