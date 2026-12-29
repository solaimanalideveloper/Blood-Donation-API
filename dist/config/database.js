import { connectToMongoDB } from "./db.js";
import { ensureDatabaseIndexes } from "./indexes.js";
let initialization;
export function initializeDatabase() {
    if (!initialization) {
        initialization = (async () => {
            await connectToMongoDB();
            await ensureDatabaseIndexes();
        })().catch((error) => {
            initialization = undefined;
            throw error;
        });
    }
    return initialization;
}
