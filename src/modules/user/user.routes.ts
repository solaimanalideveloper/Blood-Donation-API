import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import userController from "./user.controller.ts";
import {
  adminDonorProfileSchema,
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
  "/me/donor-profile",
  rbac(["admin"]),
  userController.getMyDonorProfile,
);
userRouter.patch(
  "/me/donor-profile",
  rbac(["admin"]),
  validate({ body: adminDonorProfileSchema }),
  userController.updateMyDonorProfile,
);
userRouter.get(
  "/",
  rbac(["admin"]),
  validate({ query: userListQuerySchema }),
  userController.listUsers,
);
userRouter.get(
  "/:id",
  rbac(["admin"]),
  validate({ params: userIdParamsSchema }),
  userController.getUserDetails,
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
