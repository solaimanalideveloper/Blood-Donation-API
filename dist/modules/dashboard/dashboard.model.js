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
