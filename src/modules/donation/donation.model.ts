// import type { TBloodGroup } from "./donor.model"; // path apnar folder onujayi thik korun

export type TDonationStatus = "pending" | "inprogress" | "done" | "canceled";

export type TBloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export interface IDonationRequest {
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
//   bloodGroup: TBloodGroup;
  donationDate: string; // YYYY-MM-DD
  donationTime: string; // HH:mm
  requestMessage: string;
  donationStatus: TDonationStatus;
  donorId: string | null;
  donorName: string | null;
  donorEmail: string | null;
}
