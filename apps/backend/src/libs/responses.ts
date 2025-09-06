import { ApiResponse } from "@repo/types/common";

export function ok<T>(data: T, init?: ResponseInit) {
    const body: ApiResponse<T> = { success: true, data };
    return new Response(JSON.stringify(body), {
        headers: { "content-type": "application/json" },
        ...init
    });
}

export function fail(code: string, message: string, details?: any, status= 400) {
    const body = { success: false, error: { code, message, details } }
    return new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json"}
    });
}