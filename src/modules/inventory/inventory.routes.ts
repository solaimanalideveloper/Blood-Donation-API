import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import inventoryController from "./inventory.controller.ts";
import {
  adjustInventorySchema,
  createInventorySchema,
  inventoryIdParamsSchema,
} from "./inventory.validation.ts";

export const inventoryRouter = Router();

inventoryRouter.use(authenticate);
inventoryRouter.get("/", rbac(["hospital", "admin"]), inventoryController.listInventory);
inventoryRouter.post(
  "/",
  rbac(["hospital", "admin"]),
  validate({ body: createInventorySchema }),
  inventoryController.addInventory,
);
inventoryRouter.patch(
  "/:id",
  rbac(["hospital", "admin"]),
  validate({ params: inventoryIdParamsSchema, body: adjustInventorySchema }),
  inventoryController.adjustInventory,
);
