import { donorsCollection, type IDonor } from "./donor.model.ts";


const loadAllDonors = async (): Promise<IDonor[]> => {
  const cursor = donorsCollection.find();
  return cursor.toArray();
};

export default {
  loadAllDonors,
};
