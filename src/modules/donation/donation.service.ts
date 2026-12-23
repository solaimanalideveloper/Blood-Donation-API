import {
  donationsCollection,
  type IDonationRequest,
} from "./donation.model.ts";

const loadAllDonations = async (): Promise<IDonationRequest[]> => {
  return donationsCollection.find().toArray();
};

export default {
  loadAllDonations,
};
