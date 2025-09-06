import { Hono } from "hono";
import { ok } from "../../../libs/responses";

export const adminRoutes = new Hono()

adminRoutes.get("/dashboard", (c) => ok({ hint: "admin dashboard metrics here" }))