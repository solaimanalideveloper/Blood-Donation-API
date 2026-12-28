import type { AccountStatus, UserRole } from "../auth/auth.interface.ts";
import type { BloodGroup } from "../donation/donation.interface.ts";

export interface UserListFilters {
  page: number;
  limit: number;
  sortBy: "createdAt" | "email" | "role" | "status";
  sortOrder: "asc" | "desc";
  role?: UserRole;
  status?: AccountStatus;
  search?: string;
}

export interface UserRoleStatusUpdate {
  role?: UserRole;
  status?: AccountStatus;
}

export interface ProfileUpdate {
  name?: string;
  avatarUrl?: string | null;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  availability?: boolean;
  eligibility?: boolean;
  lastDonationDate?: string | null;
  hospitalName?: string;
  contact?: string;
  licenseNumber?: string | null;
}

export interface PersistedProfileUpdate
  extends Omit<ProfileUpdate, "lastDonationDate" | "name" | "avatarUrl"> {
  lastDonationDate?: Date | null;
}

export interface AdminDonorProfileUpdate {
  optedIn: boolean;
  bloodGroup: BloodGroup | null;
  district: string;
  upazila: string;
  eligibility: boolean;
  lastDonationDate: string | null;
}
