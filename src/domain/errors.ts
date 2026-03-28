export class SwapError extends Error {
  public readonly code: string;

  public constructor(code: string, message: string) {
    super(message);
    this.name = 'SwapError';
    this.code = code;
  }
}

export class RetryableSwapError extends SwapError {
  public constructor(code: string, message: string) {
    super(code, message);
    this.name = 'RetryableSwapError';
  }
}

export class ValidationError extends SwapError {
  public constructor(message: string) {
    super('VALIDATION_ERROR', message);
    this.name = 'ValidationError';
  }
}

export class StateTransitionError extends SwapError {
  public constructor(from: string, to: string) {
    super('STATE_TRANSITION_ERROR', `Invalid swap transition: ${from} -> ${to}`);
    this.name = 'StateTransitionError';
  }
}

export class StoreCorruptionError extends SwapError {
  public constructor(path: string, message: string) {
    super('STORE_CORRUPTION', `Invalid swap record at ${path}: ${message}`);
    this.name = 'StoreCorruptionError';
  }
}
