import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import optionalAuth from "../../middlewares/optional-auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import createRateLimiter from "../../utils/rate-limit.ts";
import contactController from "./contact.controller.ts";
import {
  contactIdParamsSchema,
  contactListQuerySchema,
  contactStatusSchema,
  createContactSchema,
} from "./contact.validation.ts";

export const contactRouter = Router();

contactRouter.post(
  "/",
  createRateLimiter(60_000, 10, "Too many contact submissions"),
  optionalAuth,
  validate({ body: createContactSchema }),
  contactController.createContact,
);
contactRouter.get(
  "/",
  authenticate,
  rbac(["admin"]),
  validate({ query: contactListQuerySchema }),
  contactController.listContacts,
);
contactRouter.patch(
  "/:id/status",
  authenticate,
  rbac(["admin"]),
  validate({ params: contactIdParamsSchema, body: contactStatusSchema }),
  contactController.updateContactStatus,
);
