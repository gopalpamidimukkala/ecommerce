import { Hono } from "hono";
import { userProfileAddressRoutes } from "./profile-addresses";

export const userRoutes = new Hono();

userRoutes.route("/", userProfileAddressRoutes);

// you can add more user/* routers later, e.g. cart, wishlist
