import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import validate from "../../middlewares/validate.ts";
import createRateLimiter from "../../utils/rate-limit.ts";
import authController from "./auth.controller.ts";
import {
  passwordResetSchema,
  signInSchema,
  signUpSchema,
  verifyEmailSchema,
} from "./auth.validation.ts";

export const authRouter = Router();

const strictAuthLimit = createRateLimiter(15 * 60_000, 5, "Too many authentication attempts");
const moderateAuthLimit = createRateLimiter(60_000, 30, "Too many authentication requests");
const publicReadLimit = createRateLimiter(60_000, 60, "Too many verification requests");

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
authRouter.post("/sign-out", moderateAuthLimit, authenticate, authController.signOut);
authRouter.post(
  "/password-reset",
  strictAuthLimit,
  validate({ body: passwordResetSchema }),
  authController.passwordReset,
);
authRouter.get(
  "/verify-email",
  publicReadLimit,
  validate({ query: verifyEmailSchema }),
  authController.verifyEmail,
);
authRouter.get("/me", moderateAuthLimit, authenticate, authController.getMe);
