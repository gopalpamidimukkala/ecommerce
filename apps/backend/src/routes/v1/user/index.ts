import { Hono } from "hono";
import { userProfileAddressRoutes } from "./profile-addresses";
import { wishlistRoutes } from "./wishlist";
import { cartRoutes } from "./cart";
import { checkoutRoutes } from "./checkout";
import { orderRoutes } from "./orders";

export const userRoutes = new Hono();

userRoutes.route("/", userProfileAddressRoutes);
userRoutes.route("/", wishlistRoutes);
userRoutes.route("/", cartRoutes);
userRoutes.route("/", checkoutRoutes);
userRoutes.route("/", orderRoutes);

// you can add more user/* routers later, e.g. cart, wishlist
