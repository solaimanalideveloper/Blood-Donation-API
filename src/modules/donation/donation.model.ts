import { db } from "../../config/db.ts";
import type { IDonation, IDonationRequest } from "./donation.interface.ts";

export const donationRequestsCollection =
  db.collection<IDonationRequest>("donationRequests");
export const donationsCollection = db.collection<IDonation>("donations");
export const inventoryCollection = db.collection("bloodInventory");
export const appointmentsCollection = db.collection("appointments");
