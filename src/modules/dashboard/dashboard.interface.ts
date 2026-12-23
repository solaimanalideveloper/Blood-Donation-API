import type { BloodGroup } from "../donation/donation.interface.ts";
import type { UserRole } from "../auth/auth.interface.ts";

export interface DashboardActor {
  id: string;
  role: UserRole;
}

export interface DashboardFilters {
  startDate?: string;
  endDate?: string;
  hospitalId?: string;
  bloodGroup?: BloodGroup;
}
