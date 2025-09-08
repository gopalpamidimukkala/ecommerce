import { Hono } from "hono";
import { staffOrdersRoutes } from "./orders";
import { staffInventoryRoutes } from "./inventory";
import { staffShipmentsRoutes } from "./shipments";

export const staffRoutes = new Hono();

staffRoutes.route("/", staffOrdersRoutes);
staffRoutes.route("/", staffInventoryRoutes);
staffRoutes.route("/", staffShipmentsRoutes);