import type { ObjectId } from "mongodb";
import type { UserRole } from "../auth/auth.interface.ts";

export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export type DonationRequestStatus = "pending" | "inprogress" | "done" | "canceled";

export interface IDonationRequest {
  _id?: ObjectId;
  requesterId?: ObjectId;
  donorId: ObjectId | null;
  recipientId: ObjectId | null;
  hospitalId: ObjectId | null;
  bloodGroup: BloodGroup;
  division?: string;
  district: string;
  upazila: string;
  units: number;
  recipientName?: string;
  contactNumber?: string;
  hospitalName?: string;
  address?: string;
  donationDate?: string;
  donationTime?: string;
  requestMessage?: string;
  status: DonationRequestStatus;
  appointmentId: ObjectId | null;
  donorSnapshot: DonorSnapshot | null;
  createdAt: Date;
  updatedAt: Date;
}

export type DonationRequestUpdate = Partial<
  Pick<
    IDonationRequest,
    | "bloodGroup"
    | "division"
    | "district"
    | "upazila"
    | "units"
    | "recipientName"
    | "contactNumber"
    | "hospitalName"
    | "address"
    | "donationDate"
    | "donationTime"
    | "requestMessage"
  >
>;

export interface DonorSnapshot {
  donorId: ObjectId;
  name: string;
  email: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  phone: string | null;
  capturedAt: Date;
}

export interface IDonation {
  _id?: ObjectId;
  requestId: ObjectId;
  donorId: ObjectId;
  hospitalId: ObjectId;
  bloodGroup: BloodGroup;
  units: number;
  donationDate: Date;
  donorInfo: {
    donorId: ObjectId;
    name: string;
    bloodGroup: BloodGroup;
    district: string;
    upazila: string;
    contact: string | null;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface DonationListFilters {
  page: number;
  limit: number;
  sortBy: "createdAt" | "updatedAt";
  sortOrder: "asc" | "desc";
  search?: string;
  startDate?: string;
  endDate?: string;
  status?: DonationRequestStatus;
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
  donorId?: string;
  hospitalId?: string;
}

export interface DonationActor {
  id: string;
  role: UserRole;
  name?: string | null;
  email?: string;
}
