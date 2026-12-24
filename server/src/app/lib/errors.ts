export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(
    statusCode: number,
    message: string,
    code = "APP_ERROR",
    details?: Record<string, unknown>,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(
    message = "Bad request.",
    code = "BAD_REQUEST",
    details?: Record<string, unknown>
  ) {
    super(400, message, code, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(
    message = "Unauthorized.",
    code = "UNAUTHORIZED",
    details?: Record<string, unknown>
  ) {
    super(401, message, code, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = "Forbidden.",
    code = "FORBIDDEN",
    details?: Record<string, unknown>
  ) {
    super(403, message, code, details);
  }
}

export class NotFoundError extends AppError {
  constructor(
    message = "Resource not found.",
    code = "NOT_FOUND",
    details?: Record<string, unknown>
  ) {
    super(404, message, code, details);
  }
}

export class ConflictError extends AppError {
  constructor(
    message = "Resource conflict.",
    code = "CONFLICT",
    details?: Record<string, unknown>
  ) {
    super(409, message, code, details);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(
    message = "Too many requests.",
    code = "TOO_MANY_REQUESTS",
    details?: Record<string, unknown>
  ) {
    super(429, message, code, details);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(
    message = "Service temporarily unavailable.",
    code = "SERVICE_UNAVAILABLE",
    details?: Record<string, unknown>
  ) {
    super(503, message, code, details);
  }
}
