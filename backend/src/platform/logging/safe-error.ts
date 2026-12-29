/** What may be written about an unexpected error. */
export interface SafeError {
  readonly type: string;
  readonly code?: string;
  /** Where it happened: the stack without its message. */
  readonly at: readonly string[];
}

/**
 * An error's message can quote data (a database error names the values of the row), so the log
 * keeps only its class, its code and its stack frames (ADR-0007).
 */
export function safeError(error: unknown): SafeError {
  if (!(error instanceof Error)) return { type: typeof error, at: [] };
  const { code } = error as { code?: unknown };
  // Frames only: everything before the first one belongs to the message.
  const at = (error.stack ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^at .*:\d+:\d+\)?$/.test(line))
    .slice(0, 12);
  return {
    type: error.constructor.name,
    ...(typeof code === 'string' && /^[A-Z0-9_]{1,40}$/i.test(code) && { code }),
    at,
  };
}
