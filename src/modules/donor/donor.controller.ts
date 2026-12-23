import type { Request, Response } from "express";
import donorService from "./donor.service.ts";

const getAllDonors = async (req: Request, res: Response) => {
  const donors = await donorService.loadAllDonors();
  res.send({ data: donors });
};

export default {
  getAllDonors,
};
