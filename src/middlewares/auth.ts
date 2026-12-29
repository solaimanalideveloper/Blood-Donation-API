import type { RequestHandler } from "express";
import { ObjectId } from "mongodb";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.ts";
import { accessTokenSecret } from "../config/access-token.ts";
import { usersCollection } from "../modules/auth/auth.model.ts";
import type { UserRole, AccountStatus } from "../modules/auth/auth.interface.ts";
import AppError from "../utils/app-error.ts";
import { verifyAccessToken } from "../utils/access-token.ts";

async function getUserById(id: string) {
  if (!ObjectId.isValid(id)) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid authenticated user");
  }
  const user = await usersCollection.findOne(
    { _id: new ObjectId(id) },
    { projection: { email: 1, name: 1, avatarUrl: 1, role: 1, status: 1 } },
  );
  if (!user) throw new AppError(401, "UNAUTHORIZED", "Authenticated user no longer exists");
  if (
    !["donor", "recipient", "hospital", "volunteer", "admin"].includes(user.role ?? "") ||
    !["active", "blocked"].includes(user.status ?? "")
  ) {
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
    role: user.role as UserRole,
    status: user.status as AccountStatus,
  };
}

export const getAuthenticatedUser = async (headers: Headers) => {
  const authorization = headers.get("authorization");
  if (authorization !== null) return getBearerAuthenticatedUser(headers);

  return getSessionAuthenticatedUser(headers);
};

export const getBearerAuthenticatedUser = async (headers: Headers) => {
  const authorization = headers.get("authorization");
  if (authorization === null) {
    throw new AppError(401, "UNAUTHORIZED", "A valid Bearer token is required");
  }

  const match = /^Bearer\s+(\S+)$/i.exec(authorization);
  if (!match) {
    throw new AppError(401, "UNAUTHORIZED", "A valid Bearer token is required");
  }

  const userId = await verifyAccessToken(match[1], accessTokenSecret);
  if (!userId) throw new AppError(401, "UNAUTHORIZED", "Invalid or expired access token");
  return getUserById(userId);
};

export const getSessionAuthenticatedUser = async (headers: Headers) => {
  const session = await auth.api.getSession({ headers });
  if (!session) return null;
  return getUserById(session.user.id);
};

export const authenticateSession: RequestHandler = async (req, _res, next) => {
  const headers = fromNodeHeaders(req.headers);
  headers.delete("authorization");
  const user = await getSessionAuthenticatedUser(headers);
  if (!user) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication is required"));
    return;
  }

  req.user = user;
  next();
};

const authenticate: RequestHandler = async (req, _res, next) => {
  const user = await getBearerAuthenticatedUser(fromNodeHeaders(req.headers));
  req.user = user;
  next();
};

export default authenticate;
