/**
 * The configured data source cannot serve requests (e.g. private mode not available).
 * API routes map it to 503; any other error is treated as unexpected (500).
 */
export class DataSourceUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataSourceUnavailableError";
  }
}
