import { donorsCollection } from "../donor/donor.model.js";
export async function searchDonorProfiles(filters) {
    const profileFilter = {
        ...(filters.bloodGroup ? { bloodGroup: filters.bloodGroup } : {}),
        ...(filters.district ? { district: filters.district } : {}),
        ...(filters.upazila ? { upazila: filters.upazila } : {}),
        ...(filters.availability !== undefined
            ? { availability: filters.availability }
            : {}),
    };
    const sortDirection = filters.sortOrder === "asc" ? 1 : -1;
    const [result] = await donorsCollection
        .aggregate([
        { $match: profileFilter },
        {
            $lookup: {
                from: "users",
                localField: "userId",
                foreignField: "_id",
                as: "user",
            },
        },
        { $unwind: "$user" },
        {
            $match: {
                "user.status": "active",
                $or: [
                    { "user.role": "donor" },
                    { "user.role": "admin", adminOptIn: true },
                ],
            },
        },
        {
            $facet: {
                data: [
                    { $sort: { createdAt: sortDirection } },
                    { $skip: (filters.page - 1) * filters.limit },
                    { $limit: filters.limit },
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
                ],
                total: [{ $count: "count" }],
            },
        },
    ])
        .toArray();
    const total = result?.total[0]?.count ?? 0;
    return {
        data: result?.data ?? [],
        meta: {
            page: filters.page,
            limit: filters.limit,
            total,
            totalPages: Math.ceil(total / filters.limit),
        },
    };
}
