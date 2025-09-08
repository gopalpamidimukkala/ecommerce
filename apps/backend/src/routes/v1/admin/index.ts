import { Hono } from "hono";
import { adminMediaRoutes } from "./media";
import { adminTaxonomyRoutes } from "./taxonomy";
import { adminProductsRoutes } from "./products";
import { adminPricingRoutes } from "./pricing";
import { adminAnalyticsRoutes } from "./analytics";


export const adminRoutes = new Hono();

adminRoutes.route("/", adminMediaRoutes);
adminRoutes.route("/", adminTaxonomyRoutes);
adminRoutes.route("/", adminProductsRoutes);
adminRoutes.route("/", adminPricingRoutes);
adminRoutes.route("/", adminAnalyticsRoutes);