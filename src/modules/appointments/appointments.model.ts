import { ObjectId } from "mongodb";
import type { ClientSession } from "mongodb";
import { db } from "../../config/db.ts";
import type { IAppointment } from "./appointments.interface.ts";

export const appointmentsCollection = db.collection<IAppointment>("appointments");

export async function createAppointment(
  appointment: IAppointment,
  session?: ClientSession,
) {
  const result = await appointmentsCollection.insertOne(appointment, { session });
  return { ...appointment, _id: result.insertedId };
}

export function findAppointmentById(id: string) {
  return appointmentsCollection.findOne({ _id: new ObjectId(id) });
}

export async function listAppointments(query: Record<string, unknown>) {
  return appointmentsCollection.find(query).sort({ slotTime: 1 }).toArray();
}

export async function setAppointmentStatus(id: string, status: IAppointment["status"]) {
  await appointmentsCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: { status, updatedAt: new Date() } },
  );
  return findAppointmentById(id);
}
