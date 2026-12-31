/// <reference path="./types/express.d.ts" />
import { disconnectFromMongoDB } from "./config/db.js";
import { initializeDatabase } from "./config/database.js";
import { env } from "./config/env.js";
async function startServer() {
    await initializeDatabase();
    const { default: app } = await import("./app.js");
    app.listen(env.PORT, () => {
        console.log(`Blood Donation Application API listening on port ${env.PORT}`);
    });
}
startServer().catch(async (error) => {
    console.error("Failed to start API server", error);
    try {
        await disconnectFromMongoDB();
    }
    catch (disconnectError) {
        console.error("Failed to close MongoDB after startup failure", disconnectError);
    }
    process.exitCode = 1;
});
