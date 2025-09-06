import { prismaClient } from "@repo/db";
import { use } from "hono/jsx";

export async function getOrCreateUserByClerkId(clerkUserId:string, email?:string | null) {
    // Try existing
    let user = await prismaClient.user.findUnique({
        where: {
            clerkUserId
        }
    })

    if (user) {
        return user
    }
     // Create minimal profile (role defaults to CUSTOMER via schema)
    user = await prismaClient.user.create({
        data: {
            clerkUserId,
            email: email ?? `${clerkUserId}@placeholder.local` // Citext requires a value; fallback if Clerk email missing
        }
    });
    return user
}