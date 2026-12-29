import type { ObjectId } from "mongodb";
import type { DonationRequestStatus } from "../donation/donation.interface.ts";
import type { UserRole } from "../auth/auth.interface.ts";

export type FundingStatus =
  | "pledged"
  | "paid"
  | "refunded"
  | "partially_refunded"
  | "failed";

export interface IFunding {
  _id?: ObjectId;
  requestId: ObjectId;
  payerId: ObjectId;
  amount: number;
  currency: string;
  purpose: string | null;
  status: FundingStatus;
  relatedPaymentId: ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface FundingFilters {
  page: number;
  limit: number;
  sortBy: "createdAt" | "amount";
  sortOrder: "asc" | "desc";
  requestId?: string;
  payerId?: string;
  status?: FundingStatus;
}

export interface FundingActor {
  id: string;
  role: UserRole;
}
