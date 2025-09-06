import { Hono } from "hono";
import { ok } from "../../../libs/responses";

export const health = new Hono();

health.get("/health", (c) => ok({ status: "ok" }))