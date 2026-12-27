import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
export const hospitalsCollection = db.collection("hospitals");
export async function listHospitals(filters) {
    const query = {};
    if (filters.divisionId)
        query.divisionId = filters.divisionId;
    if (filters.districtId)
        query.districtId = filters.districtId;
    if (filters.upazilaId)
        query.upazilaId = filters.upazilaId;
    if (filters.hospitalType)
        query.hospitalType = filters.hospitalType;
    if (filters.search)
        query.nameNormalized = new RegExp(filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (filters.status !== "all") {
        const visibleStatuses = [
            { verificationStatus: filters.status },
            { verificationStatus: { $exists: false }, status: filters.status },
        ];
        if (filters.status === "approved" && filters.includeImported) {
            visibleStatuses.push({ source: "github_import", verificationStatus: "pending" }, { source: "github_import", verificationStatus: { $exists: false }, status: "pending" });
        }
        query.$or = visibleStatuses;
    }
    const [data, total] = await Promise.all([
        hospitalsCollection
            .find(query, {
            projection: {
                name: 1,
                nameBn: 1,
                hospitalType: 1,
                divisionId: 1,
                districtId: 1,
                upazilaId: 1,
                address: 1,
                phone: 1,
                emergencyAvailable: 1,
                icuAvailable: 1,
                ambulanceAvailable: 1,
                verificationStatus: 1,
                source: 1,
                submittedBy: 1,
                verifiedBy: 1,
                status: 1,
                createdAt: 1,
            },
        })
            .sort({ name: 1 })
            .skip((filters.page - 1) * filters.limit)
            .limit(filters.limit)
            .toArray(),
        hospitalsCollection.countDocuments(query),
    ]);
    return { data, total };
}
export async function findHospitalByNormalizedName(upazilaId, nameNormalized) {
    return hospitalsCollection.findOne({ upazilaId, nameNormalized });
}
export async function createHospital(input) {
    const result = await hospitalsCollection.insertOne(input);
    return { ...input, _id: result.insertedId };
}
export async function resubmitHospital(id, status, createdBy) {
    await hospitalsCollection.updateOne({ _id: id }, { $set: { status, createdBy, updatedAt: new Date() } });
    return hospitalsCollection.findOne({ _id: id });
}
export async function updateHospitalStatus(id, status) {
    await hospitalsCollection.updateOne({ _id: new ObjectId(id) }, { $set: { status, updatedAt: new Date() } });
    return hospitalsCollection.findOne({ _id: new ObjectId(id) });
}
export async function recordHospitalAction(actorId, hospitalId, action) {
    await db.collection("auditLogs").insertOne({
        actorId: new ObjectId(actorId),
        action,
        targetCollection: "hospitals",
        targetId: hospitalId,
        createdAt: new Date(),
    });
}
export async function findHospitalById(id) {
    return hospitalsCollection.findOne({ _id: new ObjectId(id) });
}
export async function updateHospital(id, update) {
    await hospitalsCollection.updateOne({ _id: new ObjectId(id) }, { $set: { ...update, updatedAt: new Date() } });
    return findHospitalById(id);
}
export async function deleteHospital(id) {
    return hospitalsCollection.deleteOne({ _id: new ObjectId(id) });
}
export async function findDuplicateHospitals() {
    return hospitalsCollection
        .aggregate([
        { $match: { nameNormalized: { $exists: true } } },
        { $group: { _id: { upazilaId: "$upazilaId", nameNormalized: "$nameNormalized" }, count: { $sum: 1 }, ids: { $push: "$_id" } } },
        { $match: { count: { $gt: 1 } } },
        { $sort: { count: -1 } },
    ])
        .toArray();
}
