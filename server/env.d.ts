/**
 * The backend touches exactly one Node global. Declaring it here rather than
 * adding @types/node keeps the DOM lib (which supplies Request, Response and
 * crypto.randomUUID) free of conflicts, and adds no dependency.
 */
declare const process: { env: Record<string, string | undefined> };
