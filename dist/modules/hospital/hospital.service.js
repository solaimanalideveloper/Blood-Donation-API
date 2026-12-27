import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
import AppError from "../../utils/app-error.js";
import { validateHospitalLocation } from "../../config/bangladesh-location.js";
import * as hospitalModel from "./hospital.model.js";
export async function getHospitals(filters, isAdmin) {
    if (!isAdmin && filters.status !== "approved") {
        throw new AppError(403, "FORBIDDEN", "Only admins can view unapproved hospitals");
    }
    const { data, total } = await hospitalModel.listHospitals(filters);
    return {
        data: data.map((hospital) => {
            const verificationStatus = hospital.verificationStatus ?? hospital.status;
            if (!isAdmin && filters.includeImported && hospital.source === "github_import") {
                return {
                    id: hospital._id.toString(),
                    name: hospital.name,
                    nameBn: hospital.nameBn ?? "",
                    divisionId: hospital.divisionId,
                    districtId: hospital.districtId,
                    upazilaId: hospital.upazilaId,
                    verificationStatus,
                    source: hospital.source,
                };
            }
            return {
                id: hospital._id.toString(),
                name: hospital.name,
                nameBn: hospital.nameBn ?? "",
                hospitalType: hospital.hospitalType,
                divisionId: hospital.divisionId,
                districtId: hospital.districtId,
                upazilaId: hospital.upazilaId,
                address: hospital.address,
                phone: hospital.phone,
                emergencyAvailable: hospital.emergencyAvailable,
                icuAvailable: hospital.icuAvailable,
                ambulanceAvailable: hospital.ambulanceAvailable,
                verificationStatus,
                status: verificationStatus,
                latitude: hospital.latitude,
                longitude: hospital.longitude,
                description: hospital.description,
                source: hospital.source,
                submittedBy: hospital.submittedBy?.toString() ?? hospital.createdBy?.toString() ?? null,
                verifiedBy: hospital.verifiedBy?.toString() ?? null,
                createdAt: hospital.createdAt,
                updatedAt: hospital.updatedAt,
            };
        }),
        meta: {
            page: filters.page,
            limit: filters.limit,
            total,
            totalPages: Math.ceil(total / filters.limit),
        },
    };
}
export async function addHospital(input, actor) {
    const name = String(input.name).trim().replace(/\s+/g, " ");
    const nameNormalized = name.toLocaleLowerCase("en");
    if (!validateHospitalLocation(String(input.divisionId), String(input.districtId), String(input.upazilaId))) {
        throw new AppError(400, "VALIDATION_ERROR", "Division, district and upazila do not match existing Bangladesh location data");
    }
    const existing = await hospitalModel.findHospitalByNormalizedName(String(input.upazilaId), nameNormalized);
    const status = "pending";
    if (existing && existing.status !== "rejected") {
        throw new AppError(409, "CONFLICT", "A hospital with this name already exists here");
    }
    if (existing?._id) {
        const resubmitted = await hospitalModel.resubmitHospital(existing._id, status, new ObjectId(actor.id));
        if (!resubmitted)
            throw new AppError(404, "NOT_FOUND", "Hospital not found");
        await hospitalModel.recordHospitalAction(actor.id, existing._id, "hospital.resubmitted");
        return {
            id: resubmitted._id.toString(),
            name: resubmitted.name,
            status: resubmitted.status,
            createdAt: resubmitted.createdAt,
        };
    }
    const now = new Date();
    const hospital = await hospitalModel.createHospital({
        name,
        nameNormalized,
        nameBn: String(input.nameBn ?? ""),
        hospitalType: input.hospitalType,
        divisionId: String(input.divisionId),
        districtId: String(input.districtId),
        upazilaId: String(input.upazilaId),
        address: String(input.address),
        phone: String(input.phone ?? ""),
        email: String(input.email ?? ""),
        website: String(input.website ?? ""),
        latitude: input.latitude,
        longitude: input.longitude,
        emergencyAvailable: Boolean(input.emergencyAvailable),
        icuAvailable: Boolean(input.icuAvailable),
        ambulanceAvailable: Boolean(input.ambulanceAvailable),
        description: String(input.description ?? ""),
        verificationStatus: status,
        source: "community",
        submittedBy: new ObjectId(actor.id),
        verifiedBy: null,
        status,
        createdBy: new ObjectId(actor.id),
        createdAt: now,
        updatedAt: now,
    });
    await hospitalModel.recordHospitalAction(actor.id, hospital._id, "hospital.created");
    return {
        id: hospital._id.toString(),
        name: hospital.name,
        status: hospital.status,
        createdAt: hospital.createdAt,
    };
}
export async function setHospitalStatus(id, status, actorId) {
    const hospital = await hospitalModel.updateHospital(id, {
        verificationStatus: status,
        status,
        verifiedBy: new ObjectId(actorId),
    });
    if (!hospital)
        throw new AppError(404, "NOT_FOUND", "Hospital not found");
    await hospitalModel.recordHospitalAction(actorId, new ObjectId(id), `hospital.${status}`);
    return {
        id: hospital._id.toString(),
        name: hospital.name,
        status: hospital.status,
        updatedAt: hospital.updatedAt,
    };
}
export async function getHospitalById(id) {
    const hospital = await hospitalModel.findHospitalById(id);
    if (!hospital)
        throw new AppError(404, "NOT_FOUND", "Hospital not found");
    return hospital;
}
export async function editHospital(id, input, actorId) {
    if (input.divisionId && input.districtId && input.upazilaId &&
        !validateHospitalLocation(String(input.divisionId), String(input.districtId), String(input.upazilaId))) {
        throw new AppError(400, "VALIDATION_ERROR", "Division, district and upazila do not match");
    }
    const update = { ...input, updatedAt: new Date() };
    if (input.verificationStatus)
        update.status = input.verificationStatus;
    if (typeof input.name === "string") {
        update.name = input.name.trim().replace(/\s+/g, " ");
        update.nameNormalized = String(update.name).toLocaleLowerCase("en");
    }
    const hospital = await hospitalModel.updateHospital(id, update);
    if (!hospital)
        throw new AppError(404, "NOT_FOUND", "Hospital not found");
    await hospitalModel.recordHospitalAction(actorId, hospital._id, "hospital.updated");
    return hospital;
}
export async function removeHospital(id, actorId) {
    const hospital = await hospitalModel.findHospitalById(id);
    if (!hospital)
        throw new AppError(404, "NOT_FOUND", "Hospital not found");
    await hospitalModel.deleteHospital(id);
    await hospitalModel.recordHospitalAction(actorId, hospital._id, "hospital.deleted");
    return { id };
}
export async function getDuplicateHospitals() {
    return hospitalModel.findDuplicateHospitals();
}
export async function reportHospital(id, input, actorId) {
    const hospital = await hospitalModel.findHospitalById(id);
    if (!hospital)
        throw new AppError(404, "NOT_FOUND", "Hospital not found");
    const report = {
        hospitalId: hospital._id,
        reportedBy: new ObjectId(actorId),
        reason: input.reason,
        message: input.message,
        status: "open",
        createdAt: new Date(),
    };
    await db.collection("hospitalReports").insertOne(report);
    return report;
}
export async function listHospitalReports() {
    return db.collection("hospitalReports").find({}).sort({ createdAt: -1 }).limit(200).toArray();
}
