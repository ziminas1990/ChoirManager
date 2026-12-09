import { Expected, Status } from "@src/utils/expected.js";

export type DepositJournalOperation = {
    date: Date;
    system_id: string;
    before: number;
    after: number;
    comment?: string;
    meta: { type: "custom" } | { type: "subscription"; month: number; year: number };
};

export type DepositJournalState = {
    balance: number;
    subscription_months: ReadonlySet<string>;
};

// Journal entries are supplied in chronological order; equal dates retain input order.
// A journal starts at zero, so imported opening balances need an explicit operation.
export function calculate_deposit_journal(
    system_id: string,
    operations: readonly DepositJournalOperation[],
): Expected<DepositJournalState> {
    if (!system_id || system_id.trim() !== system_id) {
        return Expected.err("Invalid system_id");
    }

    let balance = 0;
    let previous_time = -Infinity;
    const subscription_months = new Set<string>();
    for (const [index, operation] of operations.entries()) {
        const valid = validate_deposit_operation(operation);
        if (!valid.ok) {
            return Expected.err(`Operation ${index}: ${valid.error}`);
        }
        if (operation.system_id !== system_id) {
            return Expected.err(`Operation ${index}: unexpected system_id`);
        }
        if (operation.date.getTime() < previous_time) {
            return Expected.err(`Operation ${index}: dates are out of order`);
        }
        if (operation.before !== balance) {
            return Expected.err(`Operation ${index}: balance does not continue the journal`);
        }
        balance = operation.after;
        previous_time = operation.date.getTime();
        if (operation.meta.type === "subscription") {
            subscription_months.add(subscription_key(operation.meta.year, operation.meta.month));
        }
    }
    return Expected.ok({ balance, subscription_months });
}

export function validate_deposit_operation(operation: unknown): Status {
    if (!is_record(operation) || !has_only_keys(operation, ["date", "system_id", "before", "after", "comment", "meta"])) {
        return Expected.err("Invalid operation");
    }
    if (!(operation.date instanceof Date) || !Number.isFinite(operation.date.getTime())) {
        return Expected.err("Invalid date");
    }
    if (typeof operation.system_id !== "string" || !operation.system_id.trim()
        || operation.system_id !== operation.system_id.trim()) {
        return Expected.err("Invalid system_id");
    }
    if (typeof operation.before !== "number" || !Number.isFinite(operation.before)
        || typeof operation.after !== "number" || !Number.isFinite(operation.after)) {
        return Expected.err("Invalid balance");
    }
    if (operation.comment !== undefined && typeof operation.comment !== "string") {
        return Expected.err("Invalid comment");
    }
    if (!is_record(operation.meta)) {
        return Expected.err("Invalid metadata");
    }
    if (operation.meta.type === "custom") {
        if (!has_only_keys(operation.meta, ["type"])) {
            return Expected.err("Invalid custom metadata");
        }
    } else if (operation.meta.type === "subscription") {
        if (!has_only_keys(operation.meta, ["type", "month", "year"])
            || typeof operation.meta.month !== "number" || !Number.isInteger(operation.meta.month)
            || operation.meta.month < 1 || operation.meta.month > 12
            || typeof operation.meta.year !== "number" || !Number.isInteger(operation.meta.year)
            || operation.meta.year < 1 || operation.meta.year > 9999) {
            return Expected.err("Invalid subscription metadata");
        }
    } else {
        return Expected.err("Invalid metadata type");
    }
    if (operation.before === operation.after) {
        return Expected.err("Operation must change the balance");
    }
    if (operation.meta.type === "subscription" && operation.after >= operation.before) {
        return Expected.err("Subscription must be a withdrawal");
    }
    return Expected.ok(undefined);
}

// Presence of a subscription entry closes the month, regardless of amount.
// Custom credits do not cancel a subscription; correcting it is outside this model.
export function is_subscription_closed(state: DepositJournalState, year: number, month: number): boolean {
    return state.subscription_months.has(subscription_key(year, month));
}

function subscription_key(year: number, month: number): string {
    return `${year}-${month}`;
}

function is_record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function has_only_keys(value: Record<string, unknown>, keys: readonly string[]): boolean {
    return Object.keys(value).every(key => keys.includes(key));
}
