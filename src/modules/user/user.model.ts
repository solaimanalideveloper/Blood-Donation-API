import { ObjectId } from "mongodb";
import { client, db } from "../../config/db.ts";
import type { AccountStatus, UserRole } from "../auth/auth.interface.ts";
import type {
  PersistedProfileUpdate,
  UserListFilters,
} from "./user.interface.ts";
import type { IDonor } from "../donor/donor.interface.ts";

export const usersCollection = db.collection("users");
const auditLogsCollection = db.collection("auditLogs");
const donorProfilesCollection = db.collection<IDonor>("donorProfiles");
const adminRoleGovernance = db.collection<{ _id: string; sequence: number }>(
  "adminRoleGovernance",
);

function profileCollection(role: UserRole) {
  if (role === "donor") return db.collection("donorProfiles");
  if (role === "recipient") return db.collection("recipientProfiles");
  if (role === "hospital") return db.collection("hospitalProfiles");
  if (role === "admin") return db.collection("adminProfiles");
  return null;
}

export async function findUserById(id: string) {
  return usersCollection.findOne(
    { _id: new ObjectId(id) },
    {
      projection: {
        email: 1,
        name: 1,
        avatarUrl: 1,
        role: 1,
        status: 1,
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

export async function findAdminDonorProfile(userId: string) {
  return donorProfilesCollection.findOne({ userId: new ObjectId(userId) });
}

export async function updateAdminDonorProfile(
  userId: string,
  fields: {
    optedIn: boolean;
    bloodGroup: IDonor["bloodGroup"];
    district: string;
    upazila: string;
    eligibility: boolean;
    lastDonationDate: Date | null;
  },
) {
  const id = new ObjectId(userId);
  const now = new Date();
  const { optedIn, ...profile } = fields;
  return donorProfilesCollection.updateOne(
    { userId: id },
    {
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
    },
    { upsert: true },
  );
}

export async function updateUserDetails(
  userId: string,
  fields: { name?: string; avatarUrl?: string | null },
) {
  return usersCollection.updateOne(
    { _id: new ObjectId(userId) },
    { $set: { ...fields, updatedAt: new Date() } },
  );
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
    role === "admin" ? { upsert: true } : {},
  );
  return result.matchedCount > 0 || result.upsertedCount > 0;
}

export async function listUsers(filters: UserListFilters) {
  const query: {
    role?: UserRole;
    status?: AccountStatus;
    $or?: Array<Record<string, RegExp>>;
  } = {};
  if (filters.role) query.role = filters.role;
  if (filters.status) query.status = filters.status;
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

export async function updateAdminUser(
  id: string,
  actorId: string,
  fields: { role?: UserRole; status?: AccountStatus },
) {
  const session = client.startSession();
  const resultUser: {
    value: { _id: ObjectId; role: UserRole; status: AccountStatus } | null;
  } = { value: null };
  try {
    await adminRoleGovernance.updateOne(
      { _id: "admin-role-governance" },
      { $setOnInsert: { sequence: 0 } },
      { upsert: true },
    );
    await session.withTransaction(async () => {
      if (fields.role !== undefined || fields.status !== undefined) {
        await adminRoleGovernance.updateOne(
          { _id: "admin-role-governance" },
          { $inc: { sequence: 1 } },
          { session },
        );
      }
      const targetId = new ObjectId(id);
      const target = await usersCollection.findOne({ _id: targetId }, { session });
      if (!target) return;
      if (id === actorId && fields.role !== undefined && fields.role !== target.role) {
        throw new Error("SELF_ROLE_CHANGE");
      }
      if (
        fields.role !== undefined &&
        target.role === "admin" &&
        fields.role !== "admin"
      ) {
        const admins = await usersCollection.countDocuments(
          { role: "admin" },
          { session },
        );
        if (admins <= 1) throw new Error("LAST_ADMIN");
      }
      if (
        fields.status === "blocked" &&
        target.role === "admin" &&
        target.status === "active"
      ) {
        const activeAdmins = await usersCollection.countDocuments(
          { role: "admin", status: "active" },
          { session },
        );
        if (activeAdmins <= 1) throw new Error("LAST_ADMIN");
      }
      const result = await usersCollection.updateOne(
        { _id: targetId },
        { $set: { ...fields, updatedAt: new Date() } },
        { session },
      );
      if (result.matchedCount === 1) {
        resultUser.value = {
          _id: targetId,
          role: fields.role ?? target.role,
          status: fields.status ?? target.status,
        };
      }
    });
  } finally {
    await session.endSession();
  }
  return resultUser.value;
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
