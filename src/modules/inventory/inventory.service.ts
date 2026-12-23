import { ObjectId } from "mongodb";
import AppError from "../../utils/app-error.ts";
import { getOwnedHospitalIds, ownsHospitalId } from "../../utils/hospital-access.ts";
import type { InventoryActor, IBloodInventory } from "./inventory.interface.ts";
import * as inventoryModel from "./inventory.model.ts";

export async function listInventory(actor: InventoryActor) {
  const query =
    actor.role === "admin"
      ? {}
      : { hospitalId: { $in: await getOwnedHospitalIds(actor.id) } };
  const items = await inventoryModel.listInventory(query);
  return items.map((item) => ({
    id: item._id!.toString(),
    hospitalId: item.hospitalId.toString(),
    bloodGroup: item.bloodGroup,
    units: item.units,
    expiryDate: item.expiryDate,
    lowStockThreshold: item.lowStockThreshold,
    lowStock: item.units <= item.lowStockThreshold,
  }));
}

export async function addInventory(
  input: {
    hospitalId?: string;
    bloodGroup: IBloodInventory["bloodGroup"];
    units: number;
    expiryDate: string;
    lowStockThreshold: number;
  },
  actor: InventoryActor,
) {
  if (actor.role === "hospital" && input.hospitalId && input.hospitalId !== actor.id) {
    throw new AppError(403, "FORBIDDEN", "Hospitals can only manage their own inventory");
  }
  if (actor.role === "admin" && !input.hospitalId) {
    throw new AppError(400, "VALIDATION_ERROR", "A hospitalId is required for admins");
  }
  const hospitalId = input.hospitalId ?? actor.id;
  if (!ObjectId.isValid(hospitalId)) {
    throw new AppError(400, "VALIDATION_ERROR", "A valid hospitalId is required");
  }
  if (
    actor.role === "hospital" &&
    !(await ownsHospitalId(actor.id, new ObjectId(hospitalId)))
  ) {
    throw new AppError(403, "FORBIDDEN", "Hospitals can only manage their own inventory");
  }
  const now = new Date();
  const item: IBloodInventory = {
    hospitalId: new ObjectId(hospitalId),
    bloodGroup: input.bloodGroup,
    units: input.units,
    expiryDate: new Date(input.expiryDate),
    lowStockThreshold: input.lowStockThreshold,
    lowStockFlag: input.units <= input.lowStockThreshold,
    createdAt: now,
    updatedAt: now,
  };
  const saved = await inventoryModel.insertInventory(item);
  await inventoryModel.recordInventoryAction(
    actor.id,
    saved._id!,
    "inventory.created",
    { bloodGroup: item.bloodGroup, units: item.units },
  );
  return { ...item, id: saved._id!.toString(), hospitalId };
}

export async function changeInventory(
  id: string,
  input: {
    unitsChange: number;
    expiryDate?: string;
    lowStockThreshold?: number;
  },
  actor: InventoryActor,
) {
  const current = await inventoryModel.findInventoryById(id);
  if (!current) throw new AppError(404, "NOT_FOUND", "Inventory record not found");
  if (
    actor.role !== "admin" &&
    !(await ownsHospitalId(actor.id, current.hospitalId))
  ) {
    throw new AppError(403, "FORBIDDEN", "You can only manage your hospital inventory");
  }
  const matched = await inventoryModel.adjustInventory(id, input.unitsChange, {
    ...(input.expiryDate ? { expiryDate: new Date(input.expiryDate) } : {}),
    ...(input.lowStockThreshold !== undefined
      ? { lowStockThreshold: input.lowStockThreshold }
      : {}),
  });
  if (!matched) {
    throw new AppError(409, "CONFLICT", "Inventory adjustment would make units negative");
  }
  await inventoryModel.recordInventoryAction(
    actor.id,
    current._id!,
    "inventory.adjusted",
    input,
  );
  const updated = await inventoryModel.findInventoryById(id);
  return {
    id,
    hospitalId: updated!.hospitalId.toString(),
    bloodGroup: updated!.bloodGroup,
    units: updated!.units,
    expiryDate: updated!.expiryDate,
    lowStockThreshold: updated!.lowStockThreshold,
    lowStock: updated!.units <= updated!.lowStockThreshold,
  };
}
