import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
export const usersCollection = db.collection("users");
const donorProfilesCollection = db.collection("donorProfiles");
const recipientProfilesCollection = db.collection("recipientProfiles");
const hospitalProfilesCollection = db.collection("hospitalProfiles");
export async function createProfileStub(userId, role) {
    if (!ObjectId.isValid(userId)) {
        throw new Error("Authentication provider returned an invalid user id");
    }
    const id = new ObjectId(userId);
    const now = new Date();
    const common = { userId: id, createdAt: now, updatedAt: now };
    if (role === "donor") {
        await donorProfilesCollection.updateOne({ userId: id }, {
            $setOnInsert: {
                ...common,
                bloodGroup: null,
                district: "",
                upazila: "",
                availability: false,
                eligibility: false,
                lastDonationDate: null,
                totalDonations: 0,
            },
        }, { upsert: true });
        return;
    }
    if (role === "recipient") {
        await recipientProfilesCollection.updateOne({ userId: id }, {
            $setOnInsert: {
                ...common,
                bloodGroup: null,
                district: "",
                upazila: "",
            },
        }, { upsert: true });
        return;
    }
    if (role === "hospital") {
        await hospitalProfilesCollection.updateOne({ userId: id }, {
            $setOnInsert: {
                ...common,
                hospitalName: "",
                district: "",
                upazila: "",
                contact: "",
                licenseNumber: null,
            },
        }, { upsert: true });
    }
}
