# TASK-035: Add deposit operations through administrator approval

## Background

Administrators need to record deposit changes without editing a spreadsheet. An AI assistant can prepare an operation, but must not approve it on their behalf.

## Require

Allow an administrator to request a `custom` credit or withdrawal or a `subscription` withdrawal through the administrator's assistant. Present the proposed operation for explicit confirmation using existing administration conventions. This capability depends on [TASK-033](./closed/TASK-033.md) and [TASK-034](TASK-034.md) and belongs to [EPIC-002](epics/EPIC-002.md).

Administrators only add operations in this scope; editing existing operations is not part of this task.

## Acceptance

- The proposal identifies the participant, amount, before and after balances, comment and, for a subscription, its month and year.
- An ambiguous participant or operation is resolved before confirmation.
- Only the initiating administrator with current permission can confirm; a conversation message or tool call alone does not constitute confirmation.
- Rejection or expiry adds no operation. Repeated confirmations do not duplicate it.
- If the balance changes before confirmation, the operation is reviewed again against the current balance before it can be added.
- Storage and delivery failures are reported accurately. Existing deposit consumers remain on their current source until the migration switch.
