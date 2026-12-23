import type { IDonor } from "./donor.model.ts";

const fakeDonor: IDonor[] = [
  {
    userId: "675a1b2c3d4e5f6789012345",
    bloodGroup: "A+",
    dateOfBirth: "2000-05-15T00:00:00.000Z",
    gender: "male",
    phone: "01712345678",
    location: {
      divisionId: "dhaka",
      districtId: "dhaka",
      upazilaId: "savar",
      address: "Savar, Dhaka",
    },
    isAvailable: true,
    lastDonationDate: "2026-08-10T00:00:00.000Z",
  },
  {
    userId: "675a1b2c3d4e5f6789012346",
    bloodGroup: "B+",
    dateOfBirth: "1998-11-20T00:00:00.000Z",
    gender: "female",
    phone: "01812345678",
    location: {
      divisionId: "chattogram",
      districtId: "chattogram",
      upazilaId: "pahartali",
      address: "Pahartali, Chattogram",
    },
    isAvailable: true,
    lastDonationDate: null,
  },
  {
    userId: "675a1b2c3d4e5f6789012347",
    bloodGroup: "O-",
    dateOfBirth: "2002-03-08T00:00:00.000Z",
    gender: "male",
    phone: "01912345678",
    location: {
      divisionId: "rajshahi",
      districtId: "rajshahi",
      upazilaId: "boalia",
      address: "Boalia, Rajshahi",
    },
    isAvailable: false,
    lastDonationDate: "2026-11-15T00:00:00.000Z",
  },
];

const loadAllDonors = async (): Promise<IDonor[]> => {
  return fakeDonor;
};

export default {
    loadAllDonors,
}