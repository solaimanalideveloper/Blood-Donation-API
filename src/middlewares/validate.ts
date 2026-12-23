import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import AppError from "../utils/app-error.ts";

type RequestSchemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

export default function validate(schemas: RequestSchemas): RequestHandler {
  return (req, _res, next) => {
    for (const part of ["body", "params", "query"] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        next(
          new AppError(
            400,
            "VALIDATION_ERROR",
            "Invalid request data",
            result.error.issues.map((issue) => ({
              field: issue.path.join("."),
              message: issue.message,
            })),
          ),
        );
        return;
      }

      if (part === "body") req.body = result.data;
    }

    next();
  };
}
