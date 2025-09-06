export class HttpError extends Error {
    status: number;
    code: string;
    details?: any;
    constructor(status: number, code: string, message: string, details?: any) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

export const E = {
    validation: (details?: any) => new HttpError(400, "VALIDATION_ERROR", "Invalid input", details),
    unauthorized: () => new HttpError(401, "UNAUTHORIZED", "Authentication required"),
    forbidden: () => new HttpError(403, "FORBIDDEN", "Not allowed"),
    notFound: (what = "Resource") => new HttpError(404, "NOT_FOUND", `${what} not found`),
    conflict: (msg = "Conflict") => new HttpError(409, "CONFLICT", msg),
};