export type ExpenseErrorCode =
  | "CREATE_FAILED"
  | "UPDATE_FAILED"
  | "REMOVE_FAILED"
  | "READ_FAILED"
  | "SEARCH_FAILED"
  | "WATCH_FAILED";

export class ExpenseRepositoryError extends Error {
  constructor(
    public readonly code: ExpenseErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message);
    this.name = "ExpenseRepositoryError";

    if (options?.cause) {
      this.cause = options.cause;
    }
  }
}

export function isExpenseRepositoryError(
  error: unknown,
): error is ExpenseRepositoryError {
  return error instanceof ExpenseRepositoryError;
}

export function getExpenseErrorMessage(error: unknown): string {
  if (!isExpenseRepositoryError(error)) {
    return "Terjadi kesalahan yang tidak terduga.";
  }

  switch (error.code) {
    case "CREATE_FAILED":
      return "Expense gagal dibuat.";
    case "UPDATE_FAILED":
      return "Expense gagal diupdate.";
    case "REMOVE_FAILED":
      return "Expense gagal dihapus.";
    case "READ_FAILED":
      return "Data expense gagal dimuat.";
    case "SEARCH_FAILED":
      return "Pencarian expense gagal.";
    case "WATCH_FAILED":
      return "Sinkronisasi data expense gagal.";
  }
}
