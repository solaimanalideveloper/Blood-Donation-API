import type { IDonationRequest } from "./donation.model.ts";

export const fakeDonations: IDonationRequest[] = [
  {
    requesterId: "675a1b2c3d4e5f6789012347",
    requesterName: "Tanvir Hasan",
    requesterEmail: "tanvir@example.com",
    recipientName: "Karim Mia",
    recipientDistrict: "dhaka",
    recipientUpazila: "savar",
    hospitalName: "Enam Medical College Hospital",
    fullAddress: "Savar, Dhaka",
    // bloodGroup: "A+",
    donationDate: "2026-12-28",
    donationTime: "10:00",
    requestMessage: "Operation er jonno 1 bag rokto dorkar.",
    donationStatus: "pending",
    donorId: null,
    donorName: null,
    donorEmail: null,
  },
  {
    requesterId: "675a1b2c3d4e5f6789012345",
    requesterName: "Rahim Uddin",
    requesterEmail: "rahim@example.com",
    recipientName: "Salma Begum",
    recipientDistrict: "chattogram",
    recipientUpazila: "pahartali",
    hospitalName: "Chattogram Medical College Hospital",
    fullAddress: "Panchlaish, Chattogram",
    // bloodGroup: "B+",
    donationDate: "2026-12-26",
    donationTime: "15:30",
    requestMessage: "Rogir joruri rokto dorkar.",
    donationStatus: "inprogress",
    donorId: "675a1b2c3d4e5f6789012346",
    donorName: "Nusrat Jahan",
    donorEmail: "nusrat@example.com",
  },
  {
    requesterId: "675a1b2c3d4e5f6789012346",
    requesterName: "Nusrat Jahan",
    requesterEmail: "nusrat@example.com",
    recipientName: "Abdul Haque",
    recipientDistrict: "rajshahi",
    recipientUpazila: "boalia",
    hospitalName: "Rajshahi Medical College Hospital",
    fullAddress: "Laxmipur, Rajshahi",
    // bloodGroup: "O-",
    donationDate: "2026-11-15",
    donationTime: "11:00",
    requestMessage: "Surgery er jonno rokto dorkar.",
    donationStatus: "done",
    donorId: "675a1b2c3d4e5f6789012347",
    donorName: "Tanvir Hasan",
    donorEmail: "tanvir@example.com",
  },
];

const loadAllDonations = async (): Promise<IDonationRequest[]> => {
  return fakeDonations;
};

export default {
  loadAllDonations,
};
