import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { client, db } from "./db.ts";
import { env, frontendOrigin } from "./env.ts";
import AppError from "../utils/app-error.ts";

if (!env.BETTER_AUTH_SECRET) {
  throw new Error("Set BETTER_AUTH_SECRET to a random value of at least 32 characters");
}

export const auth = betterAuth({
  database: mongodbAdapter(db, { client, usePlural: true }),
  baseURL: env.BETTER_AUTH_URL ?? env.API_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [frontendOrigin],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url }) => {
      if (env.NODE_ENV === "production") {
        throw new AppError(
          503,
          "INTERNAL_SERVER_ERROR",
          "Password reset email delivery is not configured",
        );
      }
      console.info(`Password reset link for ${user.email}: ${url}`);
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "donor",
        input: false,
      },
      status: {
        type: "string",
        required: true,
        defaultValue: "active",
        input: false,
      },
    },
  },
  advanced: {
    useSecureCookies: env.NODE_ENV === "production",
    cookiePrefix: "blood-donation",
  },
});