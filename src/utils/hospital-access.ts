import { ObjectId } from "mongodb";
import { db } from "../config/db.ts";

export async function getOwnedHospitalIds(userId: string): Promise<ObjectId[]> {
  const ownerId = new ObjectId(userId);
  const hospitals = await db
    .collection("hospitals")
    .find({ createdBy: ownerId }, { projection: { _id: 1 } })
    .toArray();
  return [ownerId, ...hospitals.map((hospital) => hospital._id)];
}

export async function ownsHospitalId(userId: string, hospitalId: ObjectId) {
  const ownedIds = await getOwnedHospitalIds(userId);
  return ownedIds.some((id) => id.equals(hospitalId));
}
