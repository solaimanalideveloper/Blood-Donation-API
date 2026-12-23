import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
export const inventoryCollection = db.collection("bloodInventory");
export async function insertInventory(item) {
    const result = await inventoryCollection.insertOne(item);
    return { ...item, _id: result.insertedId };
}
export function findInventoryById(id) {
    return inventoryCollection.findOne({ _id: new ObjectId(id) });
}
export async function adjustInventory(id, unitsChange, fields) {
    const result = await inventoryCollection.updateOne({
        _id: new ObjectId(id),
        ...(unitsChange < 0 ? { units: { $gte: Math.abs(unitsChange) } } : {}),
    }, [
        {
            $set: {
                units: { $add: ["$units", unitsChange] },
                ...(fields.expiryDate ? { expiryDate: fields.expiryDate } : {}),
                ...(fields.lowStockThreshold !== undefined
                    ? { lowStockThreshold: fields.lowStockThreshold }
                    : {}),
                updatedAt: "$$NOW",
            },
        },
        {
            $set: {
                lowStockFlag: { $lte: ["$units", "$lowStockThreshold"] },
            },
        },
    ]);
    return result.matchedCount;
}
export async function listInventory(query) {
    return inventoryCollection
        .find(query)
        .sort({ bloodGroup: 1 })
        .toArray();
}
export async function recordInventoryAction(actorId, inventoryId, action, metadata) {
    await db.collection("auditLogs").insertOne({
        actorId: new ObjectId(actorId),
        action,
        targetCollection: "bloodInventory",
        targetId: inventoryId,
        metadata,
        createdAt: new Date(),
    });
}
