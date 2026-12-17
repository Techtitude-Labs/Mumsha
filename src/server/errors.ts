/** An expected failure with a message that is safe to show to the caller. */
export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFoundError = (what: string) => new AppError(404, `${what} not found`);
