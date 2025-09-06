import { Hono } from "hono";
import { ok } from "../../../libs/responses";

export const staffRoutes = new Hono()

staffRoutes.get("/orders", (c) => ok({ hint: "list staff-visible orders here" }))