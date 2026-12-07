import { IJournal } from "@src/interfaces/journal.js";
import { IAutomaticReportsStorage } from "@src/interfaces/storage/automatic_reports_storage.js";
import { Expected, Status } from "@src/utils/expected.js";
import { Config, GoogleSpreadsheetAutomaticReportsStorage } from "./google_spreadsheet.js";

export type AutomaticReportsStorageConfig = { type: "google_spreadsheet" } & Config;

export class AutomaticReportsStorageFactory {
    static create(config: AutomaticReportsStorageConfig, journal: IJournal)
    : Expected<IAutomaticReportsStorage>
    {
        const verified = this.verify(config);
        if (!verified.ok) {
            return verified.cast_error();
        }
        return Expected.ok(new GoogleSpreadsheetAutomaticReportsStorage(config, journal));
    }

    static verify(config: AutomaticReportsStorageConfig): Status {
        if (config?.type !== "google_spreadsheet") {
            return Expected.err("'type' must be google_spreadsheet");
        }
        if (typeof config.google_sheet_id !== "string" || !config.google_sheet_id.trim()) {
            return Expected.err("'google_sheet_id' must be specified");
        }
        if (typeof config.range !== "string" || !config.range.trim()) {
            return Expected.err("'range' must be specified");
        }
        return Expected.ok(undefined);
    }
}
