# TASK-037: Reconstruct deposit history with Codex and user review

## Background

Legacy balance and membership entries can describe the same underlying change. Their history may be incomplete or ambiguous, so mechanical conversion can double count withdrawals or invent a past that cannot be established.

## Require

Provide a Codex-assisted reconstruction workflow using the exports from [TASK-036](TASK-036.md). Produce a proposed new journal for each participant, retain links to source records, and distinguish supported reconstructions from assumptions and reconciliation adjustments. Ask the user to resolve ambiguity rather than silently choosing an interpretation. This task belongs to [EPIC-002](epics/EPIC-002.md).

## Acceptance

- Proposed operations use SystemId and the new journal contract.
- Possible balance and membership pairs are considered without automatically counting both as independent withdrawals.
- Ambiguous cases are presented to the user with relevant evidence and choices; unresolved cases are not silently approved.
- Decisions, adjustments and their reasons remain traceable to source data.
- The workflow produces reviewable proposals without writing to production storage.
