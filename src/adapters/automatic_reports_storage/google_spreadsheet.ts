import { GoogleSpreadsheet } from "@src/api/google_docs.js";
import { AutomaticReportDefinition, ChatSpecifier } from "@src/entities/automatic_report.js";
import { IJournal } from "@src/interfaces/journal.js";
import { IAutomaticReportsStorage } from "@src/interfaces/storage/automatic_reports_storage.js";
import { Expected } from "@src/utils/expected.js";

export type Config = {
    google_sheet_id: string;
    range: string;
};

const column_names = [
    "name", "chat_specifier", "prompt", "first_report_at", "interval", "history_days"
];
const chat_specifiers = Object.values(ChatSpecifier);
const hour_ms = 60 * 60 * 1000;

export class GoogleSpreadsheetAutomaticReportsStorage implements IAutomaticReportsStorage {
    private readonly sheet: GoogleSpreadsheet;
    private readonly journal: IJournal;

    constructor(private readonly config: Config, parent_journal: IJournal) {
        this.sheet = new GoogleSpreadsheet(config.google_sheet_id);
        this.journal = parent_journal.child(
            "automatic_reports_storage", { range: config.range });
    }

    async fetch_all(): Promise<Expected<AutomaticReportDefinition[]>> {
        const result = await this.sheet.read(this.config.range, { allow_empty: true });
        if (!result.ok) {
            return result.wrap_error("Failed to read automatic report definitions");
        }
        const [header, ...rows] = result.value;
        if (!header) {
            return Expected.ok([]);
        }

        const labels = header.map(value => String(value ?? "").trim().toLowerCase());
        const columns = column_names.map(name => labels.indexOf(name));
        const invalid_column = column_names.find((name, index) =>
            columns[index] < 0 || columns[index] !== labels.lastIndexOf(name));
        if (invalid_column) {
            return Expected.err(`Automatic report definitions header must contain exactly one '${invalid_column}' column`);
        }

        const definitions: AutomaticReportDefinition[] = [];
        for (const [index, row] of rows.entries()) {
            const cells = columns.map(column => String(row[column] ?? "").trim());
            if (cells.every(cell => cell === "")) {
                continue;
            }
            const parsed = this.parse_row(cells);
            if (!parsed.ok) {
                this.journal.warning({ range_row: index + 2, reason: parsed.error },
                    "Skipping invalid automatic report definition");
                continue;
            }
            definitions.push(parsed.value);
        }
        return Expected.ok(definitions);
    }

    private parse_row([name, destination, prompt, first_time, interval, history]: string[])
    : Expected<AutomaticReportDefinition>
    {
        if (!name) {
            return Expected.err("'name' is required");
        }
        const chat_specifier = chat_specifiers.find(specifier => specifier === destination);
        if (!chat_specifier) {
            return Expected.err(`'chat_specifier' must be one of ${chat_specifiers.join(", ")}`);
        }
        if (!prompt) {
            return Expected.err("'prompt' is required");
        }

        const first_report_at = new Date(first_time);
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:00:00Z$/.test(first_time)
            || !Number.isFinite(first_report_at.getTime())
            || first_report_at.toISOString() !== first_time.replace("Z", ".000Z")) {
            return Expected.err("'first_report_at' must be a valid UTC hour in YYYY-MM-DDTHH:00:00Z format");
        }

        const recurrence = /^([1-9][0-9]*)([hd])$/.exec(interval);
        if (!recurrence) {
            return Expected.err("'interval' must be a positive whole number followed by h or d");
        }
        const interval_ms = Number(recurrence[1]) * (recurrence[2] === "h" ? hour_ms : 24 * hour_ms);
        if (!Number.isSafeInteger(interval_ms)) {
            return Expected.err("'interval' is too large");
        }

        const history_days = Number(history);
        if (!/^[0-9]+$/.test(history) || !Number.isSafeInteger(history_days)) {
            return Expected.err("'history_days' must be a nonnegative whole number");
        }
        return Expected.ok({ name, chat_specifier, prompt, first_report_at, interval_ms, history_days });
    }
}
