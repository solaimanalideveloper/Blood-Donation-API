import type { ObjectId } from "mongodb";
import type { BloodGroup, DonationRequestStatus } from "./donation.interface.ts";

export interface PublicDonationRequestSource {
  _id: ObjectId;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  units: number;
  createdAt: Date;
}

export interface FundableDonationRequestSource extends PublicDonationRequestSource {
  status: DonationRequestStatus;
}

export interface VolunteerDonationRequestSource {
  _id: ObjectId;
  recipientName?: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  units: number;
  status: DonationRequestStatus;
  donationDate?: string;
  donationTime?: string;
  createdAt: Date;
}

export function toPublicDonationRequest(request: PublicDonationRequestSource) {
  return {
    id: request._id.toString(),
    bloodGroup: request.bloodGroup,
    district: request.district,
    upazila: request.upazila,
    units: request.units,
    status: "pending" as const,
    createdAt: request.createdAt,
  };
}

export function toFundableDonationRequest(request: FundableDonationRequestSource) {
  return {
    id: request._id.toString(),
    bloodGroup: request.bloodGroup,
    district: request.district,
    upazila: request.upazila,
    units: request.units,
    status: request.status,
    createdAt: request.createdAt,
  };
}

export function toVolunteerDonationRequest(
  request: VolunteerDonationRequestSource,
  canBeMarkedDone: boolean,
) {
  return {
    id: request._id.toString(),
    recipientName: request.recipientName,
    bloodGroup: request.bloodGroup,
    district: request.district,
    upazila: request.upazila,
    units: request.units,
    status: request.status,
    canBeMarkedDone,
    donationDate: request.donationDate,
    donationTime: request.donationTime,
    createdAt: request.createdAt,
  };
}
