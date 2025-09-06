import { z } from "zod"

export const IntFromQuery = (def = 1, min = 1, max = 100) =>
    z.preprocess((v) => (v === undefined ? def : Number(v)), z.number().int().min(min).max(max));
  
export const BoolFromQuery = z.preprocess((v) => {
    if (typeof v === "boolean") return v;
    if (v === undefined) return undefined;
    const s = String(v).toLowerCase();
    return s === "true" || s === "1";
}, z.boolean().optional());
  
export const PageQuery = z.object({
    page: IntFromQuery(1, 1, 10_000),
    limit: IntFromQuery(20, 1, 100),
    sort: z.string().optional(),
    q: z.string().optional()
});

export type PageQuery = z.infer< typeof PageQuery>

export type ApiError = { 
    code: string;
    message: string; 
    details?:any
}

export type ApiResponse<T> = {
    success: true;
    data: T
} | {
    success: false;
    error: ApiError
}

export const IdParam = z.object({
    id: z.uuid()
})

export const UUID = z.uuid()