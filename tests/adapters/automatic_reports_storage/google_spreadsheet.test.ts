import assert from "node:assert/strict";
import { test } from "node:test";
import { google, sheets_v4 } from "googleapis";

import { AutomaticReportsStorageFactory } from "@src/adapters/automatic_reports_storage/factory.js";
import { GoogleAuth } from "@src/api/google_auth.js";
import { GoogleSpreadsheet } from "@src/api/google_docs.js";
import { MemoryJournal } from "@src/components/memory_journal.js";
import { ChatSpecifier } from "@src/entities/automatic_report.js";
import { IAutomaticReportsStorage } from "@src/interfaces/storage/automatic_reports_storage.js";
import { Expected } from "@src/utils/expected.js";

import { bot_config } from "@tests/helpers/config.js";
import { value } from "@tests/helpers/expected.js";

const header = ["name", "chat_specifier", "prompt", "first_report_at", "interval", "history_days"];
const first_report_at = "2028-02-29T09:00:00Z";
const config = {
    type: "google_spreadsheet", google_sheet_id: "test-sheet", range: "Reports!B3:G",
} as const;
const hour_ms = 3_600_000;

test("reads six report fields from the configured sheet with UTC times and elapsed intervals", async t => {
    // Motivation: sheet edits must map to the same report contract regardless
    // of column order, display whitespace, or the bot server's time zone.

    // 1. configure the storage and provide rows using all three destinations
    let storage: IAutomaticReportsStorage;
    {
        const sheets = google.sheets({ version: "v4" });
        t.mock.method(GoogleAuth, "get_sheets", () => sheets);
        t.mock.method(sheets.spreadsheets.values, "get",
            async (request: sheets_v4.Params$Resource$Spreadsheets$Values$Get) => {
                assert.equal(request.spreadsheetId, config.google_sheet_id);
                assert.equal(request.range, config.range);
                return { data: { values: [
                    [" INTERVAL ", "prompt", "name", "history_days", "first_report_at", " CHAT_SPECIFIER "],
                    ["1h", "Summarize\nattendance", "hourly", 0, first_report_at, "CHOIR"],
                    ["1d", " Daily report ", "daily", "1", first_report_at, " ANNOUNCES "],
                    ["7d", "Weekly report", "weekly", "7", first_report_at, "MANAGERS"],
                    ["14d", "Biweekly report", "biweekly", "14", first_report_at, "CHOIR"],
                ] } };
            });
        storage = value(AutomaticReportsStorageFactory.create(config, new MemoryJournal()));
    }

    // 2. read definitions and verify every field and interval conversion
    {
        const reports = value(await storage.fetch_all());
        assert.equal(reports.length, 4);
        assert.deepEqual(reports[0], {
            name: "hourly",
            chat_specifier: ChatSpecifier.CHOIR,
            prompt: "Summarize\nattendance",
            first_report_at: new Date(Date.UTC(2028, 1, 29, 9)),
            interval_ms: hour_ms,
            history_days: 0,
        });
        assert.equal(reports[1].prompt, "Daily report");
        assert.deepEqual(reports.map(report => report.chat_specifier), [
            ChatSpecifier.CHOIR, ChatSpecifier.ANNOUNCES, ChatSpecifier.MANAGERS, ChatSpecifier.CHOIR,
        ]);
        assert.deepEqual(reports.map(report => report.interval_ms / hour_ms), [1, 24, 168, 336]);
    }
});

test("reports invalid rows without discarding subsequent valid definitions", async t => {
    // Motivation: a typo in one recurring report must neither start an
    // invalid schedule nor suppress reports defined later in the sheet.

    // 1. prepare malformed rows between valid definitions
    let storage: IAutomaticReportsStorage;
    const journal = new MemoryJournal();
    const invalid_cells: [string, string][] = [
        ["name", ""],
        ["chat_specifier", ""],
        ["chat_specifier", "-1001234567890"],
        ["chat_specifier", "ANNOUNCEMENTS"],
        ["chat_specifier", "choir"],
        ["prompt", "  "],
        ["first_report_at", "2027-02-29T09:00:00Z"],
        ["first_report_at", "2028-02-29T09:00:00"],
        ["first_report_at", "2028-02-29T09:30:00Z"],
        ["interval", "0h"],
        ["interval", "-1h"],
        ["interval", "1.5d"],
        ["interval", "1w"],
        ["interval", "9007199254740993d"],
        ["history_days", ""],
        ["history_days", "-1"],
        ["history_days", "1.5"],
        ["history_days", "1e2"],
    ];
    {
        const valid = ["sample", "CHOIR", "Summarize", first_report_at, "1h", "0"];
        const invalid_rows = invalid_cells.map(([column, cell]) => {
            const row = [...valid];
            row[header.indexOf(column)] = cell;
            return row;
        });
        t.mock.method(GoogleSpreadsheet.prototype, "read", async () => Expected.ok([
            header, valid, [], ...invalid_rows, ["later", ...valid.slice(1)],
        ]));
        storage = value(AutomaticReportsStorageFactory.create(config, journal));
    }

    // 2. read valid rows and identify each malformed row by range position
    {
        const reports = value(await storage.fetch_all());
        assert.deepEqual(reports.map(report => report.name), ["sample", "later"]);
        assert.equal(journal.records.length, invalid_cells.length);
        journal.records.forEach((record, index) => {
            assert.equal(record.level, "warning");
            assert.equal(record.fields.range, config.range);
            assert.equal(record.fields.range_row, index + 4);
            assert.match(String(record.fields.reason), new RegExp(invalid_cells[index][0]));
        });
    }
});

test("refreshes definitions on every read and distinguishes an empty sheet from a failed request", async t => {
    // Motivation: edits and clearing the sheet should take effect without
    // restarting, while a failed fetch should be visible to the caller.

    // 1. configure a Sheets response the test can change during successive reads
    let storage: IAutomaticReportsStorage;
    let values: string[][] | undefined;
    let unavailable = false;
    {
        const sheets = google.sheets({ version: "v4" });
        t.mock.method(GoogleAuth, "get_sheets", () => sheets);
        t.mock.method(sheets.spreadsheets.values, "get", async () => {
            if (unavailable) {
                throw new Error("Access denied");
            }
            return { data: values ? { values } : {} };
        });
        storage = value(AutomaticReportsStorageFactory.create(config, new MemoryJournal()));
    }

    // 2. read a sheet with no values, then add and edit a row
    {
        assert.deepEqual(value(await storage.fetch_all()), []);
        values = [header];
        assert.deepEqual(value(await storage.fetch_all()), []);
        values.push(["daily", "CHOIR", "Summarize", first_report_at, "1d", "1"]);
        assert.equal(value(await storage.fetch_all())[0].interval_ms, 24 * hour_ms);
        values[1][4] = "7d";
        assert.equal(value(await storage.fetch_all())[0].interval_ms, 168 * hour_ms);
    }

    // 3. distinguish invalid headers and access errors from an empty sheet
    {
        values = [[...header, "interval"]];
        assert.match((await storage.fetch_all()).error, /header.*interval/);
        values = [header.filter(column => column !== "chat_specifier")];
        assert.match((await storage.fetch_all()).error, /header.*chat_specifier/);
        unavailable = true;
        assert.match((await storage.fetch_all()).error, /Failed to read.*Access denied/);
    }
});

test("validates automatic report storage settings through BotConfig and the storage factory", () => {
    // Motivation: a deployment with missing sheet settings must fail
    // validation before making a Google Sheets request.

    // 1. verify that a deployment can omit or configure report definitions
    {
        const openai_api_key_file = "unused";
        assert.equal(bot_config({ openai_api_key_file }).verify().ok, true);
        assert.equal(bot_config({ openai_api_key_file, automatic_reports: null }).verify().ok, true);
        const configured = bot_config({
            openai_api_key_file, automatic_reports: { type: "local", storage: config },
        });
        assert.equal(configured.verify().ok, true);
        assert.deepEqual(configured.automatic_reports?.storage, config);
    }

    // 2. reject missing sheet settings at both entry points
    for (const field of ["google_sheet_id", "range"] as const) {
        const invalid_storage = { ...config, [field]: " " };
        const configured = bot_config({
            openai_api_key_file: "unused",
            automatic_reports: { type: "local", storage: invalid_storage },
        });
        assert.match(configured.verify().error, new RegExp(`automatic_reports.*storage.*${field}`));
        assert.match(AutomaticReportsStorageFactory.create(invalid_storage, new MemoryJournal()).error,
            new RegExp(field));
    }
});
