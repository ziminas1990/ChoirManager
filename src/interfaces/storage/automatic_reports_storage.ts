import { AutomaticReportDefinition } from "@src/entities/automatic_report.js";
import { Expected } from "@src/utils/expected.js";

export interface IAutomaticReportsStorage {
    // Read the current definitions. Invalid entries are reported and skipped.
    fetch_all(): Promise<Expected<AutomaticReportDefinition[]>>;
}
