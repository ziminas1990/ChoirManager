export enum ChatSpecifier {
    CHOIR = "CHOIR",
    ANNOUNCES = "ANNOUNCES",
    MANAGERS = "MANAGERS",
}

export type AutomaticReportDefinition = {
    name: string;
    chat_specifier: ChatSpecifier;
    prompt: string;
    first_report_at: Date;
    interval_ms: number;
    history_days: number;
};
