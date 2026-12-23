import type { RequestHandler } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { getAuthenticatedUser } from "./auth.ts";

const optionalAuth: RequestHandler = async (req, _res, next) => {
  const user = await getAuthenticatedUser(fromNodeHeaders(req.headers));
  if (user) req.user = user;
  next();
};

export default optionalAuth;
