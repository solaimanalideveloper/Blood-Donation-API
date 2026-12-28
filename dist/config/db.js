import { MongoClient } from "mongodb";
import { getMongoUri } from "./env.js";
export const client = new MongoClient(getMongoUri(), {
    serverSelectionTimeoutMS: 5_000,
    connectTimeoutMS: 5_000,
});
export async function connectToMongoDB() {
    await client.connect();
    console.log("Connected to MongoDB");
    return client;
}
export const db = client.db("Blood-Donation-API");
// Call this only when your application terminates
export async function disconnectFromMongoDB() {
    await client.close();
}
