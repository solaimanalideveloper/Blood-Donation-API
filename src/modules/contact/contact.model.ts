import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import type { ContactListFilters, IContactMessage } from "./contact.interface.ts";

export const contactsCollection = db.collection<IContactMessage>("contactMessages");

export async function insertContact(message: IContactMessage) {
  const result = await contactsCollection.insertOne(message);
  return { ...message, _id: result.insertedId };
}

export async function listContacts(
  query: Record<string, unknown>,
  filters: ContactListFilters,
) {
  const [data, total] = await Promise.all([
    contactsCollection
      .find(query, {
        projection: {
          name: 1,
          email: 1,
          subject: 1,
          message: 1,
          status: 1,
          userId: 1,
          createdAt: 1,
        },
      })
      .sort({ [filters.sortBy]: filters.sortOrder === "asc" ? 1 : -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .toArray(),
    contactsCollection.countDocuments(query),
  ]);
  return { data, total };
}

export async function findContactById(id: string) {
  return contactsCollection.findOne({ _id: new ObjectId(id) });
}

export async function updateContactStatus(
  id: string,
  status: IContactMessage["status"],
) {
  await contactsCollection.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        status,
        ...(status === "resolved" ? { repliedAt: new Date() } : {}),
        updatedAt: new Date(),
      },
    },
  );
  return findContactById(id);
}
