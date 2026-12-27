import { ObjectId } from "mongodb";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";
import { usersCollection } from "../modules/auth/auth.model.js";
import AppError from "../utils/app-error.js";
export const getAuthenticatedUser = async (headers) => {
    const session = await auth.api.getSession({ headers });
    if (!session)
        return null;
    if (!ObjectId.isValid(session.user.id)) {
        throw new AppError(401, "UNAUTHORIZED", "Invalid session user");
    }
    const user = await usersCollection.findOne({ _id: new ObjectId(session.user.id) }, { projection: { email: 1, name: 1, avatarUrl: 1, role: 1, status: 1 } });
    if (!user)
        throw new AppError(401, "UNAUTHORIZED", "Session user no longer exists");
    if (!["donor", "recipient", "hospital", "volunteer", "admin"].includes(user.role ?? "") ||
        !["active", "blocked"].includes(user.status ?? "")) {
        throw new AppError(403, "FORBIDDEN", "User account is not active");
    }
    if (user.status === "blocked") {
        throw new AppError(403, "FORBIDDEN", "User account is blocked");
    }
    return {
        id: user._id.toString(),
        email: user.email,
        name: user.name ?? null,
        avatarUrl: user.avatarUrl ?? null,
        role: user.role,
        status: user.status,
    };
};
const authenticate = async (req, _res, next) => {
    const user = await getAuthenticatedUser(fromNodeHeaders(req.headers));
    if (!user) {
        next(new AppError(401, "UNAUTHORIZED", "Authentication is required"));
        return;
    }
    req.user = user;
    next();
};
export default authenticate;
