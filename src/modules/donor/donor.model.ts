import { db } from "../../config/db.ts";

export type TBloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export interface ILocation {
  divisionId: string;
  districtId: string;
  upazilaId: string;
  address: string;
}

export interface IDonor {
  userId: string;
  bloodGroup: TBloodGroup;
  dateOfBirth: string; // ISO date string
  gender: "male" | "female";
  phone: string;
  location: ILocation;
  isAvailable: boolean;
  lastDonationDate: string | null; // null = kokhono donate koreni
}

export const donorsCollection = db.collection<IDonor[]>("donors");
