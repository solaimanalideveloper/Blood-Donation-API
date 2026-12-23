import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import userController from "./user.controller.ts";
import {
  adminUserUpdateSchema,
  profileUpdateSchema,
  userIdParamsSchema,
  userListQuerySchema,
} from "./user.validation.ts";

export const userRouter = Router();

userRouter.use(authenticate);
userRouter.get("/me", userController.getMe);
userRouter.patch("/me", validate({ body: profileUpdateSchema }), userController.updateMe);
userRouter.get(
  "/",
  rbac(["admin"]),
  validate({ query: userListQuerySchema }),
  userController.listUsers,
);
userRouter.patch(
  "/:id",
  rbac(["admin"]),
  validate({ params: userIdParamsSchema, body: adminUserUpdateSchema }),
  userController.updateUser,
);
userRouter.delete(
  "/:id",
  rbac(["admin"]),
  validate({ params: userIdParamsSchema }),
  userController.deactivateUser,
);
