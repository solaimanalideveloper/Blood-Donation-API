import type { ObjectId } from "mongodb";

export type HospitalStatus = "approved" | "pending" | "rejected";
export type HospitalType = "Government" | "Private" | "Specialized" | "Medical College";
export type HospitalSource = "github_import" | "official_registry" | "community";

export interface IHospital {
  _id?: ObjectId;
  name: string;
  nameNormalized?: string;
  nameBn?: string;
  hospitalType: HospitalType;
  divisionId: string;
  districtId: string;
  upazilaId?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  emergencyAvailable: boolean;
  icuAvailable: boolean;
  ambulanceAvailable: boolean;
  description?: string;
  verificationStatus: HospitalStatus;
  source: HospitalSource;
  submittedBy: ObjectId | null;
  verifiedBy: ObjectId | null;
  sourceRecordId?: string;
  sourceData?: Record<string, unknown>;
  unmatchedLocation?: boolean;
  importError?: string;
  // Compatibility fields for hospitals created by the original implementation.
  status: HospitalStatus;
  createdBy?: ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface HospitalListFilters {
  divisionId?: string;
  districtId?: string;
  upazilaId?: string;
  hospitalType?: HospitalType;
  search?: string;
  includeImported?: boolean;
  status: HospitalStatus | "all";
  page: number;
  limit: number;
}
