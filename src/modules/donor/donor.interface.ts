import type { ObjectId } from "mongodb";
import type { BloodGroup } from "../donation/donation.interface.ts";

export interface IDonor {
  _id?: ObjectId;
  userId: ObjectId;
  bloodGroup: BloodGroup | null;
  district: string;
  upazila: string;
  availability: boolean;
  eligibility: boolean;
  lastDonationDate: Date | null;
  totalDonations: number;
  phone?: string | null;
  adminOptIn?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DonorSearchFilters {
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  availability?: boolean;
  page: number;
  limit: number;
  sortBy: "createdAt";
  sortOrder: "asc" | "desc";
}

export interface PublicDonorResult {
  id: string;
  bloodGroup: BloodGroup | null;
  district: string;
  upazila: string;
  availability: boolean;
  eligibility: boolean;
}
