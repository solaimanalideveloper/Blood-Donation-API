import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import type { AccountStatus, UserRole } from "../auth/auth.interface.ts";
import type {
  PersistedProfileUpdate,
  UserListFilters,
} from "./user.interface.ts";

export const usersCollection = db.collection("users");
const auditLogsCollection = db.collection("auditLogs");

function profileCollection(role: UserRole) {
  if (role === "donor") return db.collection("donorProfiles");
  if (role === "recipient") return db.collection("recipientProfiles");
  if (role === "hospital") return db.collection("hospitalProfiles");
  return null;
}

export async function findUserById(id: string) {
  return usersCollection.findOne(
    { _id: new ObjectId(id) },
    {
      projection: {
        email: 1,
        name: 1,
        role: 1,
        status: 1,
        emailVerified: 1,
        createdAt: 1,
      },
    },
  );
}

export async function findProfile(userId: string, role: UserRole) {
  const collection = profileCollection(role);
  if (!collection) return null;
  return collection.findOne({ userId: new ObjectId(userId) });
}

export async function updateProfile(
  userId: string,
  role: UserRole,
  fields: PersistedProfileUpdate,
) {
  const collection = profileCollection(role);
  if (!collection) return false;
  const result = await collection.updateOne(
    { userId: new ObjectId(userId) },
    { $set: { ...fields, updatedAt: new Date() } },
  );
  return result.matchedCount > 0;
}

export async function listUsers(filters: UserListFilters) {
  const query: { role?: UserRole; status?: AccountStatus } = {};
  if (filters.role) query.role = filters.role;
  if (filters.status) query.status = filters.status;

  const [users, total] = await Promise.all([
    usersCollection
      .find(query, {
        projection: { email: 1, name: 1, role: 1, status: 1, createdAt: 1 },
      })
      .sort({ [filters.sortBy]: filters.sortOrder === "asc" ? 1 : -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .toArray(),
    usersCollection.countDocuments(query),
  ]);
  return { users, total };
}

export async function updateUser(id: string, fields: { role?: UserRole; status?: AccountStatus }) {
  const result = await usersCollection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after", projection: { email: 1, role: 1, status: 1 } },
  );
  return result;
}

export async function recordAdminAction(
  actorId: string,
  action: string,
  targetId: string,
  metadata: object,
) {
  await auditLogsCollection.insertOne({
    actorId: new ObjectId(actorId),
    action,
    targetCollection: "users",
    targetId: new ObjectId(targetId),
    metadata,
    createdAt: new Date(),
  });
}
