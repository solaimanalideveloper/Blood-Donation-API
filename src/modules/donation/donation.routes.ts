import express, { type Request, type Response } from "express";

export const donationsRouter = express.Router();

donationsRouter.get("/", (req: Request, res: Response) => {
  res.send("Donation server is running for Blood Donation API");
});

// mount the router on an app
// app.use("/calendar", donationRouter);
