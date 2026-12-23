import express, { Router, type Request, type Response } from "express";
import donationController from "./donation.controller.ts";

export const donationsRouter = Router();

// donationsRouter.get("/", (req: Request, res: Response) => {
//   res.send("Donation server is running for Blood Donation API");
// });

// mount the router on an app
// app.use("/calendar", donationRouter);

donationsRouter.get("/", donationController.getAllDonations);
