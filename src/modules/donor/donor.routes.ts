import { Router, type Request, type Response } from "express";

export const donorsRouter = Router();

donorsRouter.get("/", (req: Request, res: Response) => {
  res.send({ data: [1, 2, 3, 4] });
});
