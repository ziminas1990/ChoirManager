# TASK-033: Define deposit journal operations and calculations

## Background

The current deposit model separates balances from monthly membership amounts. The new model represents both through operations on a participant's deposit.

## Require

Define a transaction journal contract using SystemId. Each operation records its date and time, balances before and after, comment, and structured JSON metadata. Support `custom` credits and withdrawals and `subscription` withdrawals with a membership month and year. A membership fee is a withdrawal, not a separate balance.

Define validation and calculation of current deposit and monthly membership status. Resolve the treatment of partial payments and multiple or corrective subscription entries before finalizing the monthly status contract. This task belongs to [EPIC-002](../epics/EPIC-002.md).

## Acceptance

- Each operation has the required fields and identifies its participant by SystemId.
- `custom` supports credits and withdrawals with an optional comment; `subscription` records a withdrawal and its month and year.
- Invalid metadata and inconsistent balance transitions are rejected.
- The current balance and membership status can be determined from the journal.
- Existing deposit behavior remains in use until the later switch.
