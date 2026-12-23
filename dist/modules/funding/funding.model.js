import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
export const fundingCollection = db.collection("funding");
export async function insertFunding(funding) {
    const result = await fundingCollection.insertOne(funding);
    return { ...funding, _id: result.insertedId };
}
export async function findFundingById(id) {
    return fundingCollection.findOne({ _id: new ObjectId(id) });
}
export async function findFundingForPayer(requestId, payerId) {
    return fundingCollection.findOne({ requestId, payerId });
}
export async function listFunding(query, filters) {
    const [data, total] = await Promise.all([
        fundingCollection
            .find(query)
            .sort({ [filters.sortBy]: filters.sortOrder === "asc" ? 1 : -1 })
            .skip((filters.page - 1) * filters.limit)
            .limit(filters.limit)
            .toArray(),
        fundingCollection.countDocuments(query),
    ]);
    return { data, total };
}
export async function updateFunding(id, status) {
    await fundingCollection.updateOne({ _id: id }, { $set: { status, updatedAt: new Date() } });
    return fundingCollection.findOne({ _id: id });
}
