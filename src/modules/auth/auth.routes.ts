import { Router } from "express";
import authenticate, { authenticateSession } from "../../middlewares/auth.ts";
import validate from "../../middlewares/validate.ts";
import createRateLimiter from "../../utils/rate-limit.ts";
import authController from "./auth.controller.ts";
import {
  passwordResetSchema,
  signInSchema,
  signUpSchema,
} from "./auth.validation.ts";

export const authRouter = Router();

const strictAuthLimit = createRateLimiter(15 * 60_000, 5, "Too many authentication attempts");
const moderateAuthLimit = createRateLimiter(60_000, 30, "Too many authentication requests");

authRouter.post(
  "/sign-up",
  strictAuthLimit,
  validate({ body: signUpSchema }),
  authController.signUp,
);
authRouter.post(
  "/sign-in",
  strictAuthLimit,
  validate({ body: signInSchema }),
  authController.signIn,
);
authRouter.post("/refresh", moderateAuthLimit, authController.refresh);
authRouter.post("/sign-out", moderateAuthLimit, authenticateSession, authController.signOut);
authRouter.post(
  "/password-reset",
  strictAuthLimit,
  validate({ body: passwordResetSchema }),
  authController.passwordReset,
);
authRouter.get("/me", moderateAuthLimit, authenticate, authController.getMe);
