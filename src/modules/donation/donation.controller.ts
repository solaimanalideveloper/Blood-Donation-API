import type { Request, Response } from "express";
import donationService from "./donation.service.ts";

const getAllDonations = async (req: Request, res: Response) => {
  const donations = await donationService.loadAllDonations();
  res.send({ data: donations });
};

export default {
  getAllDonations,
};
