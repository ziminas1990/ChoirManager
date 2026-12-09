import assert from "node:assert/strict";
import { test } from "node:test";
import {
    calculate_deposit_journal,
    DepositJournalOperation,
    is_subscription_closed,
    validate_deposit_operation,
} from "@src/entities/deposit_journal.js";

test("reconstructs a deposit and marks months with subscription entries", () => {
    // Motivation: membership entries withdraw from the same balance while
    // monthly status depends on their presence, not their amount.

    // 1. Calculate a history with credits and multiple subscription entries.
    {
        const operations: DepositJournalOperation[] = [
            { date: new Date("2026-01-01T00:00:00Z"), system_id: "user-1", before: 0, after: 100, meta: { type: "custom" } },
            { date: new Date("2026-01-02T00:00:00Z"), system_id: "user-1", before: 100, after: 90, meta: { type: "subscription", month: 1, year: 2026 } },
            { date: new Date("2026-01-02T00:00:00Z"), system_id: "user-1", before: 90, after: 80, comment: "fee", meta: { type: "subscription", month: 1, year: 2026 } },
            { date: new Date("2026-01-03T00:00:00Z"), system_id: "user-1", before: 80, after: 85, meta: { type: "custom" } },
        ];
        const result = calculate_deposit_journal("user-1", operations);
        assert.equal(result.ok, true);
        assert.equal(result.value.balance, 85);
        assert.equal(is_subscription_closed(result.value, 2026, 1), true);
        assert.equal(is_subscription_closed(result.value, 2026, 2), false);
        assert.equal(is_subscription_closed(result.value, 2025, 1), false);
    }

    // 2. An empty journal starts with a zero balance and no closed months.
    {
        const result = calculate_deposit_journal("user-1", []);
        assert.equal(result.value.balance, 0);
        assert.equal(is_subscription_closed(result.value, 2026, 1), false);
    }
});

test("rejects malformed operations and inconsistent histories", () => {
    // Motivation: invalid source data must not produce a plausible balance
    // or close a month for the wrong participant.

    // 1. Reject invalid metadata, identifiers, dates, and amounts.
    const base: DepositJournalOperation = {
        date: new Date("2026-01-01T00:00:00Z"), system_id: "user-1",
        before: 0, after: 10, meta: { type: "custom" },
    };
    {
        for (const value of [
            { ...base, system_id: " " },
            { ...base, date: new Date("invalid") },
            { ...base, after: Infinity },
            { ...base, after: 0 },
            { ...base, meta: { type: "subscription", month: 13, year: 2026 } },
            { ...base, meta: { type: "subscription", month: 1, year: 2026 } },
            { ...base, meta: { type: "custom", month: 1 } },
        ]) {
            assert.equal(validate_deposit_operation(value).ok, false);
        }
    }

    // 2. Reject a broken balance chain, mixed users, and out-of-order dates.
    {
        const next: DepositJournalOperation = {
            ...base, date: new Date("2026-01-02T00:00:00Z"), before: 10, after: 5,
        };
        assert.equal(calculate_deposit_journal("user-1", [{ ...base, before: 5 }]).ok, false);
        assert.equal(calculate_deposit_journal("user-1", [base, { ...next, before: 9 }]).ok, false);
        assert.equal(calculate_deposit_journal("user-1", [base, { ...next, system_id: "user-2" }]).ok, false);
        assert.equal(calculate_deposit_journal("user-1", [base, { ...next, date: new Date("2025-12-31T00:00:00Z") }]).ok, false);
    }
});
