import { Router } from "express";
import donorController from "./donor.controller.js";
export const donorsRouter = Router();
// donorsRouter.get("/", (req: Request, res: Response) => {
//   res.send({ data: [1, 2, 3, 4] });
// });
donorsRouter.get("/", donorController.getAllDonors);
