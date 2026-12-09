# TASK-039: Switch deposit consumers to the transaction journal

## Background

The bot currently reads deposit balances and membership values from a Google spreadsheet. After the new journal is populated and verified, deposit behavior must use it as the source of current state.

## Require

Switch deposit views, transaction history, notifications and reminders to the new journal while preserving their intended user-facing behavior. Remove the deposit module's dependency on the old spreadsheet and legacy transaction representation. Perform the switch only after [TASK-038](TASK-038.md) has been completed. This task belongs to [EPIC-002](epics/EPIC-002.md).

## Acceptance

- Deposit balances and monthly membership status come from journal operations associated with SystemId.
- Users can view their balance and transaction history; relevant notifications and reminders use the new data.
- Approved administrator operations appear in the affected deposit and history.
- Normal deposit operation no longer reads or writes the old Google spreadsheet or depends on legacy transaction storage.
- Checks cover migrated data and subsequent operations, including users whose Telegram usernames have changed.
