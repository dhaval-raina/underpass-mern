/** Base application error with HTTP status code. */
export class AppError extends Error {
  public statusCode: number;

  /**
   * @param statusCode - HTTP status code for the error response.
   * @param message - Human-readable error message.
   */
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

/** 404 error for resources that do not exist. */
export class NotFoundError extends AppError {
  /**
   * @param message - Error message (default: 'Resource not found').
   */
  constructor(message = 'Resource not found') {
    super(404, message);
    this.name = 'NotFoundError';
  }
}

/** 401 error for missing or invalid authentication. */
export class UnauthorizedError extends AppError {
  /**
   * @param message - Error message (default: 'Unauthorized').
   */
  constructor(message = 'Unauthorized') {
    super(401, message);
    this.name = 'UnauthorizedError';
  }
}

/** 403 error for insufficient permissions. */
export class ForbiddenError extends AppError {
  /**
   * @param message - Error message (default: 'Forbidden').
   */
  constructor(message = 'Forbidden') {
    super(403, message);
    this.name = 'ForbiddenError';
  }
}

/** 400 error with per-field validation error messages. */
export class ValidationError extends AppError {
  /** Map of field names to arrays of error messages. */
  public errors: Record<string, string[]>;

  /**
   * @param errors - Object keyed by field path with array of error strings.
   * @param message - Top-level error message (default: 'Validation failed').
   */
  constructor(errors: Record<string, string[]>, message = 'Validation failed') {
    super(400, message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}