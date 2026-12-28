import AppError from "../../utils/app-error.js";
import { createProfileStub } from "../auth/auth.model.js";
import * as userModel from "./user.model.js";
export async function getMyProfile(userId, role) {
    const user = await userModel.findUserById(userId);
    if (!user)
        throw new AppError(404, "NOT_FOUND", "User not found");
    const profile = await userModel.findProfile(userId, role);
    return {
        id: user._id.toString(),
        email: user.email,
        name: user.name ?? null,
        avatarUrl: user.avatarUrl ?? null,
        role: user.role,
        status: user.status,
        profile,
    };
}
export async function updateMyProfile(userId, role, updates) {
    const allowedFields = {
        donor: [
            "avatarUrl",
            "bloodGroup",
            "district",
            "upazila",
            "availability",
            "eligibility",
            "lastDonationDate",
        ],
        recipient: ["avatarUrl", "bloodGroup", "district", "upazila"],
        hospital: ["avatarUrl", "hospitalName", "district", "upazila", "contact", "licenseNumber"],
        volunteer: ["name", "avatarUrl"],
        admin: ["name", "avatarUrl", "bloodGroup", "district", "upazila"],
    };
    if (Object.keys(updates).some((field) => !allowedFields[role].some((allowedField) => allowedField === field))) {
        throw new AppError(400, "VALIDATION_ERROR", "These fields cannot be changed for this role");
    }
    const { lastDonationDate, name, avatarUrl, ...profileFields } = updates;
    if (name !== undefined || avatarUrl !== undefined) {
        await userModel.updateUserDetails(userId, { name, avatarUrl });
    }
    const profileUpdates = {
        ...profileFields,
        ...(lastDonationDate !== undefined
            ? {
                lastDonationDate: lastDonationDate
                    ? new Date(`${lastDonationDate}T00:00:00.000Z`)
                    : null,
            }
            : {}),
    };
    if (Object.keys(profileUpdates).length) {
        const updated = await userModel.updateProfile(userId, role, profileUpdates);
        if (!updated)
            throw new AppError(404, "NOT_FOUND", "Profile not found");
    }
    return { id: userId, updatedFields: updates };
}
export async function getAdminDonorProfile(userId) {
    const [donorProfile, adminProfile] = await Promise.all([
        userModel.findAdminDonorProfile(userId),
        userModel.findProfile(userId, "admin"),
    ]);
    return {
        optedIn: donorProfile?.adminOptIn === true,
        bloodGroup: donorProfile?.bloodGroup ?? adminProfile?.bloodGroup ?? null,
        district: donorProfile?.district ?? adminProfile?.district ?? "",
        upazila: donorProfile?.upazila ?? adminProfile?.upazila ?? "",
        eligibility: donorProfile?.eligibility ?? false,
        lastDonationDate: donorProfile?.lastDonationDate?.toISOString().slice(0, 10) ?? null,
    };
}
export async function updateAdminDonorProfile(userId, updates) {
    await userModel.updateAdminDonorProfile(userId, {
        ...updates,
        lastDonationDate: updates.lastDonationDate
            ? new Date(`${updates.lastDonationDate}T00:00:00.000Z`)
            : null,
    });
    return getAdminDonorProfile(userId);
}
export async function getUsers(filters) {
    const { users, total } = await userModel.listUsers(filters);
    return {
        data: users.map((user) => ({
            id: user._id.toString(),
            email: user.email,
            name: user.name ?? null,
            avatarUrl: user.avatarUrl ?? null,
            role: user.role,
            status: user.status,
            createdAt: user.createdAt,
        })),
        meta: {
            page: filters.page,
            limit: filters.limit,
            total,
            totalPages: Math.ceil(total / filters.limit),
        },
    };
}
export async function getAdminUserDetails(userId) {
    const user = await userModel.findUserById(userId);
    if (!user)
        throw new AppError(404, "NOT_FOUND", "User not found");
    const profile = await userModel.findProfile(userId, user.role);
    return {
        id: user._id.toString(),
        email: user.email,
        name: user.name ?? null,
        avatarUrl: user.avatarUrl ?? null,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        profile: profile
            ? Object.fromEntries(Object.entries(profile).filter(([key]) => !["_id", "userId", "createdAt", "updatedAt"].includes(key)))
            : null,
    };
}
export async function updateUser(targetId, actorId, updates) {
    if (targetId === actorId && updates.status === "blocked") {
        throw new AppError(409, "CONFLICT", "An admin cannot block their own account");
    }
    let updatedUser;
    try {
        updatedUser = await userModel.updateAdminUser(targetId, actorId, updates);
    }
    catch (error) {
        if (error instanceof Error && error.message === "SELF_ROLE_CHANGE") {
            throw new AppError(409, "CONFLICT", "You cannot change your own role");
        }
        if (error instanceof Error && error.message === "LAST_ADMIN") {
            throw new AppError(409, "CONFLICT", "The last active admin account cannot be demoted or blocked");
        }
        throw error;
    }
    if (!updatedUser)
        throw new AppError(404, "NOT_FOUND", "User not found");
    if (updates.role && updates.role !== "admin") {
        await createProfileStub(targetId, updates.role);
    }
    await userModel.recordAdminAction(actorId, "user.updated", targetId, updates);
    return {
        id: updatedUser._id.toString(),
        role: updatedUser.role,
        status: updatedUser.status,
    };
}
export async function deactivateUser(targetId, actorId) {
    if (targetId === actorId) {
        throw new AppError(409, "CONFLICT", "An admin cannot deactivate their own account");
    }
    let user;
    try {
        user = await userModel.updateAdminUser(targetId, actorId, { status: "blocked" });
    }
    catch (error) {
        if (error instanceof Error && error.message === "LAST_ADMIN") {
            throw new AppError(409, "CONFLICT", "The last active admin account cannot be blocked");
        }
        throw error;
    }
    if (!user)
        throw new AppError(404, "NOT_FOUND", "User not found");
    await userModel.recordAdminAction(actorId, "user.deactivated", targetId, {
        status: "blocked",
    });
    return { message: "User deactivated" };
}
