import { donorsCollection } from "./donor.model.js";
const loadAllDonors = async () => {
    const donors = await donorsCollection
        .aggregate([
        {
            $lookup: {
                from: "users",
                localField: "userId",
                foreignField: "_id",
                as: "user",
            },
        },
        { $unwind: "$user" },
        { $match: { "user.status": "active", "user.role": "donor" } },
        {
            $project: {
                id: { $toString: "$_id" },
                bloodGroup: 1,
                district: 1,
                upazila: 1,
                availability: 1,
                eligibility: 1,
                _id: 0,
            },
        },
    ])
        .toArray();
    return donors;
};
export default {
    loadAllDonors,
};
