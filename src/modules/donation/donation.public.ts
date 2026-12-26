import type { ObjectId } from "mongodb";
import type { BloodGroup } from "./donation.interface.ts";

export interface PublicDonationRequestSource {
  _id: ObjectId;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  units: number;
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
