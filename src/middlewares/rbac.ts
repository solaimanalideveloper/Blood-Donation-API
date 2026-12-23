import type { RequestHandler } from "express";
import type { UserRole } from "../modules/auth/auth.interface.ts";
import AppError from "../utils/app-error.ts";

export default function rbac(roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new AppError(403, "FORBIDDEN", "You do not have permission"));
      return;
    }
    next();
  };
}
