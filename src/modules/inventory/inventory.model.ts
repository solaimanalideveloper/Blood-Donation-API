import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import type { IBloodInventory } from "./inventory.interface.ts";

export const inventoryCollection = db.collection<IBloodInventory>("bloodInventory");

export async function insertInventory(item: IBloodInventory) {
  const result = await inventoryCollection.insertOne(item);
  return { ...item, _id: result.insertedId };
}

export function findInventoryById(id: string) {
  return inventoryCollection.findOne({ _id: new ObjectId(id) });
}

export async function adjustInventory(
  id: string,
  unitsChange: number,
  fields: { expiryDate?: Date; lowStockThreshold?: number },
) {
  const result = await inventoryCollection.updateOne(
    {
      _id: new ObjectId(id),
      ...(unitsChange < 0 ? { units: { $gte: Math.abs(unitsChange) } } : {}),
    },
    [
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
    ],
  );
  return result.matchedCount;
}

export async function listInventory(query: Record<string, unknown>) {
  return inventoryCollection
    .find(query)
    .sort({ bloodGroup: 1 })
    .toArray();
}

export async function recordInventoryAction(
  actorId: string,
  inventoryId: ObjectId,
  action: string,
  metadata: object,
) {
  await db.collection("auditLogs").insertOne({
    actorId: new ObjectId(actorId),
    action,
    targetCollection: "bloodInventory",
    targetId: inventoryId,
    metadata,
    createdAt: new Date(),
  });
}
