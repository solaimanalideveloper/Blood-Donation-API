import { env } from "../config/env.js";
import { connectToMongoDB, db, disconnectFromMongoDB, } from "../config/db.js";
import { ensureDatabaseIndexes } from "../config/indexes.js";
async function seedAdmin() {
    if (env.NODE_ENV !== "development") {
        throw new Error("The admin seed script only runs in development");
    }
    if (!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD) {
        throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD before seeding");
    }
    await connectToMongoDB();
    try {
        await ensureDatabaseIndexes();
        const existing = await db
            .collection("users")
            .findOne({ email: env.SEED_ADMIN_EMAIL });
        if (existing) {
            if (existing.role !== "admin") {
                throw new Error("The seed email is already used by a non-admin account");
            }
            console.info("Development admin already exists");
            return;
        }
        const { auth } = await import("../config/auth.js");
        await auth.api.signUpEmail({
            body: {
                email: env.SEED_ADMIN_EMAIL,
                password: env.SEED_ADMIN_PASSWORD,
                name: env.SEED_ADMIN_NAME,
            },
        });
        const roleUpdate = await db
            .collection("users")
            .updateOne({ email: env.SEED_ADMIN_EMAIL }, { $set: { role: "admin" } });
        if (roleUpdate.matchedCount !== 1) {
            throw new Error("Could not assign the admin role to the seeded account");
        }
        console.info("Development admin account created");
    }
    finally {
        await disconnectFromMongoDB();
    }
}
seedAdmin().catch((error) => {
    console.error("Failed to seed development admin", error);
    process.exitCode = 1;
});
