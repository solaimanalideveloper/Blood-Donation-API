import type { ObjectId } from "mongodb";

export type HospitalStatus = "approved" | "pending" | "rejected";

export interface IHospital {
  _id?: ObjectId;
  name: string;
  nameNormalized: string;
  divisionId: string;
  districtId: string;
  upazilaId: string;
  status: HospitalStatus;
  createdBy: ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface HospitalListFilters {
  divisionId?: string;
  districtId?: string;
  upazilaId?: string;
  status: HospitalStatus | "all";
  page: number;
  limit: number;
}
