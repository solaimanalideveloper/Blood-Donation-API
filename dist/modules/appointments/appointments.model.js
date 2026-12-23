import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
export const appointmentsCollection = db.collection("appointments");
export async function createAppointment(appointment, session) {
    const result = await appointmentsCollection.insertOne(appointment, { session });
    return { ...appointment, _id: result.insertedId };
}
export function findAppointmentById(id) {
    return appointmentsCollection.findOne({ _id: new ObjectId(id) });
}
export async function listAppointments(query) {
    return appointmentsCollection.find(query).sort({ slotTime: 1 }).toArray();
}
export async function setAppointmentStatus(id, status) {
    await appointmentsCollection.updateOne({ _id: new ObjectId(id) }, { $set: { status, updatedAt: new Date() } });
    return findAppointmentById(id);
}
