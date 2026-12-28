import { ObjectId } from "mongodb";
import { client, db } from "../../config/db.js";
export const usersCollection = db.collection("users");
const auditLogsCollection = db.collection("auditLogs");
const donorProfilesCollection = db.collection("donorProfiles");
const adminRoleGovernance = db.collection("adminRoleGovernance");
function profileCollection(role) {
    if (role === "donor")
        return db.collection("donorProfiles");
    if (role === "recipient")
        return db.collection("recipientProfiles");
    if (role === "hospital")
        return db.collection("hospitalProfiles");
    if (role === "admin")
        return db.collection("adminProfiles");
    return null;
}
export async function findUserById(id) {
    return usersCollection.findOne({ _id: new ObjectId(id) }, {
        projection: {
            email: 1,
            name: 1,
            avatarUrl: 1,
            role: 1,
            status: 1,
            createdAt: 1,
        },
    });
}
export async function findProfile(userId, role) {
    const collection = profileCollection(role);
    if (!collection)
        return null;
    return collection.findOne({ userId: new ObjectId(userId) });
}
export async function findAdminDonorProfile(userId) {
    return donorProfilesCollection.findOne({ userId: new ObjectId(userId) });
}
export async function updateAdminDonorProfile(userId, fields) {
    const id = new ObjectId(userId);
    const now = new Date();
    const { optedIn, ...profile } = fields;
    return donorProfilesCollection.updateOne({ userId: id }, {
        $set: {
            ...profile,
            adminOptIn: optedIn,
            availability: optedIn,
            updatedAt: now,
        },
        $setOnInsert: {
            userId: id,
            totalDonations: 0,
            createdAt: now,
        },
    }, { upsert: true });
}
export async function updateUserDetails(userId, fields) {
    return usersCollection.updateOne({ _id: new ObjectId(userId) }, { $set: { ...fields, updatedAt: new Date() } });
}
export async function updateProfile(userId, role, fields) {
    const collection = profileCollection(role);
    if (!collection)
        return false;
    const result = await collection.updateOne({ userId: new ObjectId(userId) }, { $set: { ...fields, updatedAt: new Date() } }, role === "admin" ? { upsert: true } : {});
    return result.matchedCount > 0 || result.upsertedCount > 0;
}
export async function listUsers(filters) {
    const query = {};
    if (filters.role)
        query.role = filters.role;
    if (filters.status)
        query.status = filters.status;
    if (filters.search) {
        const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const search = new RegExp(escaped, "i");
        query.$or = [{ name: search }, { email: search }];
    }
    const [users, total] = await Promise.all([
        usersCollection
            .find(query, {
            projection: { email: 1, name: 1, avatarUrl: 1, role: 1, status: 1, createdAt: 1 },
        })
            .sort({ [filters.sortBy]: filters.sortOrder === "asc" ? 1 : -1 })
            .skip((filters.page - 1) * filters.limit)
            .limit(filters.limit)
            .toArray(),
        usersCollection.countDocuments(query),
    ]);
    return { users, total };
}
export async function updateAdminUser(id, actorId, fields) {
    const session = client.startSession();
    const resultUser = { value: null };
    try {
        await adminRoleGovernance.updateOne({ _id: "admin-role-governance" }, { $setOnInsert: { sequence: 0 } }, { upsert: true });
        await session.withTransaction(async () => {
            if (fields.role !== undefined || fields.status !== undefined) {
                await adminRoleGovernance.updateOne({ _id: "admin-role-governance" }, { $inc: { sequence: 1 } }, { session });
            }
            const targetId = new ObjectId(id);
            const target = await usersCollection.findOne({ _id: targetId }, { session });
            if (!target)
                return;
            if (id === actorId && fields.role !== undefined && fields.role !== target.role) {
                throw new Error("SELF_ROLE_CHANGE");
            }
            if (fields.role !== undefined &&
                target.role === "admin" &&
                fields.role !== "admin") {
                const admins = await usersCollection.countDocuments({ role: "admin" }, { session });
                if (admins <= 1)
                    throw new Error("LAST_ADMIN");
            }
            if (fields.status === "blocked" &&
                target.role === "admin" &&
                target.status === "active") {
                const activeAdmins = await usersCollection.countDocuments({ role: "admin", status: "active" }, { session });
                if (activeAdmins <= 1)
                    throw new Error("LAST_ADMIN");
            }
            const result = await usersCollection.updateOne({ _id: targetId }, { $set: { ...fields, updatedAt: new Date() } }, { session });
            if (result.matchedCount === 1) {
                resultUser.value = {
                    _id: targetId,
                    role: fields.role ?? target.role,
                    status: fields.status ?? target.status,
                };
            }
        });
    }
    finally {
        await session.endSession();
    }
    return resultUser.value;
}
export async function recordAdminAction(actorId, action, targetId, metadata) {
    await auditLogsCollection.insertOne({
        actorId: new ObjectId(actorId),
        action,
        targetCollection: "users",
        targetId: new ObjectId(targetId),
        metadata,
        createdAt: new Date(),
    });
}
