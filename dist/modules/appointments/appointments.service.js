import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
import AppError from "../../utils/app-error.js";
import { getOwnedHospitalIds, ownsHospitalId, } from "../../utils/hospital-access.js";
import * as appointmentModel from "./appointments.model.js";
import { donationRequestsCollection } from "../donation/donation.model.js";
import { donorsCollection } from "../donor/donor.model.js";
export async function bookAppointment(input, actor) {
    if (actor.role !== "donor" && actor.role !== "admin") {
        throw new AppError(403, "FORBIDDEN", "Only donors can book appointments");
    }
    if (actor.role === "admin") {
        const donorProfile = await donorsCollection.findOne({
            userId: new ObjectId(actor.id),
            adminOptIn: true,
            availability: true,
            eligibility: true,
        });
        if (!donorProfile) {
            throw new AppError(403, "FORBIDDEN", "Opt in as an available donor before booking an appointment");
        }
    }
    const hospitalId = new ObjectId(input.hospitalId);
    const approvedHospital = await db.collection("hospitals").findOne({
        _id: hospitalId,
        status: "approved",
    });
    const hospitalProfile = await db.collection("hospitalProfiles").findOne({
        userId: hospitalId,
    });
    if (!approvedHospital && !hospitalProfile) {
        throw new AppError(404, "NOT_FOUND", "Approved hospital not found");
    }
    const requestId = input.requestId ? new ObjectId(input.requestId) : null;
    if (requestId) {
        const request = await donationRequestsCollection.findOne({
            _id: requestId,
            donorId: new ObjectId(actor.id),
        });
        if (!request) {
            throw new AppError(404, "NOT_FOUND", "Your donation request was not found");
        }
        if (request.status !== "pending" && request.status !== "inprogress") {
            throw new AppError(409, "CONFLICT", "This request cannot be scheduled");
        }
        if (request.hospitalId && !request.hospitalId.equals(hospitalId)) {
            throw new AppError(409, "CONFLICT", "This request is assigned to another hospital");
        }
    }
    const now = new Date();
    const appointment = {
        donorId: new ObjectId(actor.id),
        hospitalId,
        requestId,
        slotTime: new Date(input.slotTime),
        status: "scheduled",
        createdAt: now,
        updatedAt: now,
    };
    const session = db.client.startSession();
    const result = { appointment: null };
    try {
        await session.withTransaction(async () => {
            const created = await appointmentModel.createAppointment(appointment, session);
            if (requestId) {
                const linked = await donationRequestsCollection.updateOne({ _id: requestId, donorId: new ObjectId(actor.id) }, { $set: { appointmentId: created._id, hospitalId, updatedAt: now } }, { session });
                if (linked.matchedCount !== 1) {
                    throw new AppError(409, "CONFLICT", "The donation request changed; try again");
                }
            }
            result.appointment = created;
        });
    }
    finally {
        await session.endSession();
    }
    if (!result.appointment) {
        throw new AppError(409, "CONFLICT", "Appointment was not created");
    }
    return {
        id: result.appointment._id.toString(),
        status: result.appointment.status,
        slotTime: result.appointment.slotTime,
    };
}
export async function getAppointments(actor) {
    let query;
    if (actor.role === "admin")
        query = {};
    else if (actor.role === "hospital") {
        query = { hospitalId: { $in: await getOwnedHospitalIds(actor.id) } };
    }
    else if (actor.role === "donor")
        query = { donorId: new ObjectId(actor.id) };
    else {
        const requests = await donationRequestsCollection
            .find({ recipientId: new ObjectId(actor.id) }, { projection: { _id: 1 } })
            .toArray();
        query = { requestId: { $in: requests.map((request) => request._id) } };
    }
    const appointments = await appointmentModel.listAppointments(query);
    return appointments.map((item) => ({
        id: item._id.toString(),
        donorId: item.donorId.toString(),
        hospitalId: item.hospitalId.toString(),
        requestId: item.requestId?.toString() ?? null,
        slotTime: item.slotTime,
        status: item.status,
    }));
}
export async function updateAppointment(id, status, actor) {
    const appointment = await appointmentModel.findAppointmentById(id);
    if (!appointment)
        throw new AppError(404, "NOT_FOUND", "Appointment not found");
    const ownsDonorAppointment = actor.role === "donor" &&
        appointment.donorId.toString() === actor.id &&
        status === "canceled";
    const ownsHospitalAppointment = actor.role === "hospital" &&
        (await ownsHospitalId(actor.id, appointment.hospitalId)) &&
        status !== "canceled";
    if (actor.role !== "admin" && !ownsDonorAppointment && !ownsHospitalAppointment) {
        throw new AppError(403, "FORBIDDEN", "You cannot update this appointment");
    }
    if (appointment.status !== "scheduled") {
        throw new AppError(409, "CONFLICT", "This appointment is already finished");
    }
    const updated = await appointmentModel.setAppointmentStatus(id, status);
    return { id, status: updated.status, updatedAt: updated.updatedAt };
}
