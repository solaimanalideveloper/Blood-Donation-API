import { fromNodeHeaders } from "better-auth/node";
import { APIError, isAPIError } from "better-auth/api";
import type { IncomingHttpHeaders } from "node:http";
import { auth } from "../../config/auth.ts";
import { env } from "../../config/env.ts";
import AppError from "../../utils/app-error.ts";
import { createProfileStub, usersCollection } from "./auth.model.ts";
import type { SignInInput, SignUpInput } from "./auth.interface.ts";

function mapAuthError(error: unknown): never {
  if (!isAPIError(error)) throw error;

  const status = error.statusCode;
  if (status === 401) throw new AppError(401, "UNAUTHORIZED", "Invalid email or password");
  if (status === 403) throw new AppError(403, "FORBIDDEN", "This account cannot sign in");
  if (status === 409 || status === 422) {
    throw new AppError(409, "CONFLICT", "An account with this email already exists");
  }
  if (status >= 500) {
    throw new AppError(500, "INTERNAL_SERVER_ERROR", "Authentication service failed");
  }
  throw new AppError(400, "VALIDATION_ERROR", error.message);
}

export async function signUp(input: SignUpInput, headers: IncomingHttpHeaders) {
  try {
    const result = await auth.api.signUpEmail({
      body: {
        email: input.email,
        password: input.password,
        name: input.name ?? input.email.split("@")[0],
      },
      headers: fromNodeHeaders(headers),
      returnHeaders: true,
    });

    const roleUpdate = await usersCollection.updateOne(
      { email: input.email },
      { $set: { role: input.role } },
    );
    if (roleUpdate.matchedCount !== 1) {
      throw new AppError(
        500,
        "INTERNAL_SERVER_ERROR",
        "Could not assign the new account role",
      );
    }

    await createProfileStub(result.response.user.id, input.role);
    return {
      ...result,
      response: {
        ...result.response,
        user: { ...result.response.user, role: input.role },
      },
    };
  } catch (error) {
    mapAuthError(error);
  }
}

export async function signIn(input: SignInInput, headers: IncomingHttpHeaders) {
  try {
    const result = await auth.api.signInEmail({
      body: input,
      headers: fromNodeHeaders(headers),
      returnHeaders: true,
    });
    if (result.response.user.status === "blocked") {
      throw new AppError(403, "FORBIDDEN", "This account is blocked");
    }
    return result;
  } catch (error) {
    mapAuthError(error);
  }
}

export async function signOut(headers: IncomingHttpHeaders) {
  try {
    return await auth.api.signOut({
      headers: fromNodeHeaders(headers),
      returnHeaders: true,
    });
  } catch (error) {
    mapAuthError(error);
  }
}

export async function requestPasswordReset(email: string) {
  if (env.NODE_ENV === "production") {
    throw new AppError(
      503,
      "INTERNAL_SERVER_ERROR",
      "Password reset email delivery is not configured",
    );
  }
  try {
    await auth.api.requestPasswordReset({
      body: {
        email,
        redirectTo: `${env.FRONTEND_URL}/reset-password`,
      },
    });
  } catch (error) {
    mapAuthError(error);
  }
}

export async function verifyEmail(token: string, callbackURL?: string) {
  try {
    return await auth.api.verifyEmail({
      query: {
        token,
        ...(callbackURL ? { callbackURL } : {}),
      },
    });
  } catch (error) {
    mapAuthError(error);
  }
}
