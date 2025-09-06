import { Hono } from "hono";
import { logger } from 'hono/logger'
import { cors } from "hono/cors";
import { env } from "@repo/config/env";
import { auth, rbac } from "./libs/auth";
import { health } from "./routes/v1/public/health";
import { catalog } from "./routes/v1/public/catalog";
import { userRoutes } from "./routes/v1/user";
import { staffRoutes } from "./routes/v1/staff";
import { adminRoutes } from "./routes/v1/admin";
import { fail } from "./libs/responses";
import { log } from "@repo/utils/logger";

const app = new Hono();

app.use(logger());
app.use(
    cors({
        origin: "*",
        allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization", "x-user-id", "x-user-role"]
    })
);

// auth attach (dev headers or Clerk later)
app.use("/api/*", auth);

// public v1
app.route("/api/v1", health);
app.route("/api/v1", catalog);

// rbac-protected
app.use("/api/v1/*", rbac);

app.route("/api/v1/user", userRoutes);
app.route("/api/v1/staff", staffRoutes);
app.route("/api/v1/admin", adminRoutes);

// 404
app.notFound(() => fail("NOT_FOUND", "Route not found", undefined, 404));

// global error handler (Hono uses thrown Response by default; catch other errors)
app.onError((error) => {
    console.log(error);
    return fail("INTERNAL_ERROR", "Something went wrong", undefined, 500);
});

const port = Number(process.env.PORT || 8787);
Bun.serve({
    port,
    fetch: app.fetch
  });

console.log(`➡️  API ready on http://localhost:${port}`);