import { RetryableSwapError, SwapError } from '../domain/errors.js';

export class CliUsageError extends Error {
  public readonly code: string;

  public constructor(code: string, message: string) {
    super(message);
    this.name = 'CliUsageError';
    this.code = code;
  }
}

export function formatCliError(error: unknown): { error: boolean; retryable: boolean; code: string; name: string; message: string } {
  if (error instanceof SwapError) {
    return {
      error: true,
      retryable: error instanceof RetryableSwapError,
      code: error.code,
      name: error.name,
      message: error.message,
    };
  }

  if (error instanceof CliUsageError) {
    return {
      error: true,
      retryable: false,
      code: error.code,
      name: error.name,
      message: error.message,
    };
  }

  if (error instanceof Error) {
    return {
      error: true,
      retryable: false,
      code: 'CLI_ERROR',
      name: error.name,
      message: error.message,
    };
  }

  return {
    error: true,
    retryable: false,
    code: 'CLI_ERROR',
    name: 'Error',
    message: String(error),
  };
}
