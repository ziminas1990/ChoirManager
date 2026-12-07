import {
    AutomaticReportsStorageConfig,
    AutomaticReportsStorageFactory,
} from "@src/adapters/automatic_reports_storage/factory.js";
import { Expected, Status } from "@src/utils/expected.js";

export type AutomaticReportsServiceConfigJson = {
    type: "local";
    storage: AutomaticReportsStorageConfig;
};

export class AutomaticReportsServiceConfig {
    constructor(private readonly json: AutomaticReportsServiceConfigJson) {}

    get storage(): AutomaticReportsStorageConfig {
        return this.json.storage;
    }

    verify(): Status {
        if (this.json.type !== "local") {
            return Expected.err("'type' must be local");
        }
        if (!this.storage) {
            return Expected.err("'storage' must be specified");
        }
        const verified = AutomaticReportsStorageFactory.verify(this.storage);
        if (!verified.ok) {
            return verified.wrap_error("'storage' misconfiguration");
        }
        return verified;
    }
}
