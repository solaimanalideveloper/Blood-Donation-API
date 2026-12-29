import { connectToMongoDB } from "./db.ts";
import { ensureDatabaseIndexes } from "./indexes.ts";

let initialization: Promise<void> | undefined;

export function initializeDatabase(): Promise<void> {
  if (!initialization) {
    initialization = (async () => {
      await connectToMongoDB();
      await ensureDatabaseIndexes();
    })().catch((error: unknown) => {
      initialization = undefined;
      throw error;
    });
  }

  return initialization;
}
