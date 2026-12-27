import { db } from "../../config/db.js";
const requests = db.collection("donationRequests");
const donations = db.collection("donations");
const funding = db.collection("funding");
const inventory = db.collection("bloodInventory");
const users = db.collection("users");
export async function countRequests(filter) {
    return requests.countDocuments(filter);
}
export async function countDonations(filter) {
    return donations.countDocuments({ requestId: { $exists: true }, ...filter });
}
export async function sumDonatedUnits(filter) {
    const [result] = await donations
        .aggregate([
        { $match: { requestId: { $exists: true }, ...filter } },
        { $group: { _id: null, units: { $sum: "$units" } } },
    ])
        .toArray();
    return result?.units ?? 0;
}
export async function requestsByStatus(filter) {
    const results = await requests
        .aggregate([
        { $match: filter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
    ])
        .toArray();
    return results;
}
export async function countLowStock(filter) {
    return inventory.countDocuments({
        ...filter,
        $expr: { $lte: ["$units", "$lowStockThreshold"] },
    });
}
export async function usersByRole() {
    return users
        .aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }])
        .toArray();
}
export async function countDonors() {
    return users.countDocuments({ role: "donor" });
}
export async function paidFundingByCurrency() {
    return funding
        .aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: "$currency", total: { $sum: "$amount" } } },
        { $sort: { _id: 1 } },
    ])
        .toArray();
}
export async function paidFundingBdt() {
    const [result] = await funding
        .aggregate([
        { $match: { status: "paid", currency: "BDT" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
    ])
        .toArray();
    return result?.total ?? 0;
}
export async function recentAdminUsers(limit) {
    return users
        .find({}, {
        projection: { email: 1, name: 1, avatarUrl: 1, role: 1, status: 1, createdAt: 1 },
    })
        .sort({ createdAt: -1 })
        .limit(limit)
        .toArray();
}
export async function recentAdminRequests(limit) {
    return requests
        .aggregate([
        { $sort: { createdAt: -1 } },
        { $limit: limit },
        {
            $lookup: {
                from: "users",
                localField: "donorId",
                foreignField: "_id",
                as: "donor",
            },
        },
        { $unwind: { path: "$donor", preserveNullAndEmptyArrays: true } },
        {
            $project: {
                donorId: 1,
                donorSnapshot: 1,
                recipientName: 1,
                bloodGroup: 1,
                district: 1,
                upazila: 1,
                units: 1,
                status: 1,
                donationDate: 1,
                donationTime: 1,
                createdAt: 1,
                donorName: "$donor.name",
                donorEmail: "$donor.email",
            },
        },
    ])
        .toArray();
}
export async function requestCountsByPeriod(from, to, period) {
    const unit = period === "daily" ? "day" : period === "weekly" ? "week" : "month";
    return requests
        .aggregate([
        { $match: { createdAt: { $gte: from, $lte: to } } },
        {
            $group: {
                _id: {
                    $dateTrunc: {
                        date: "$createdAt",
                        unit,
                        timezone: "Asia/Dhaka",
                        ...(period === "weekly" ? { startOfWeek: "monday" } : {}),
                    },
                },
                count: { $sum: 1 },
            },
        },
        { $sort: { _id: 1 } },
    ])
        .toArray();
}
export async function listInventory(filter) {
    return inventory
        .find(filter)
        .project({
        hospitalId: 1,
        bloodGroup: 1,
        units: 1,
        expiryDate: 1,
        lowStockThreshold: 1,
    })
        .sort({ bloodGroup: 1 })
        .toArray();
}
export async function findHospitalNames(ids) {
    const hospitals = await db
        .collection("hospitals")
        .find({ _id: { $in: ids } }, { projection: { name: 1 } })
        .toArray();
    const profiles = await db
        .collection("hospitalProfiles")
        .find({ userId: { $in: ids } }, { projection: { hospitalName: 1, userId: 1 } })
        .toArray();
    const names = new Map();
    for (const hospital of hospitals)
        names.set(hospital._id.toString(), hospital.name);
    for (const profile of profiles) {
        names.set(profile.userId.toString(), profile.hospitalName);
    }
    return names;
}
