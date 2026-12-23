import { db } from "../../config/db.js";
export const donationRequestsCollection = db.collection("donationRequests");
export const donationsCollection = db.collection("donations");
export const inventoryCollection = db.collection("bloodInventory");
export const appointmentsCollection = db.collection("appointments");
