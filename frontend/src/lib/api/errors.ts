export class ApiError extends Error {
  status: number;
  errors?: Record<string, unknown>;
  constructor(status: number, message: string, errors?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
