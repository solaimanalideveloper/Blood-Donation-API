import type { ObjectId } from "mongodb";
import type { BloodGroup } from "../donation/donation.interface.ts";
import type { UserRole } from "../auth/auth.interface.ts";

export interface IBloodInventory {
  _id?: ObjectId;
  hospitalId: ObjectId;
  bloodGroup: BloodGroup;
  units: number;
  expiryDate: Date;
  lowStockThreshold: number;
  lowStockFlag?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryActor {
  id: string;
  role: UserRole;
}
