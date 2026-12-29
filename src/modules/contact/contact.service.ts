import { ObjectId } from "mongodb";
import AppError from "../../utils/app-error.ts";
import type { ContactListFilters, ContactStatus, IContactMessage } from "./contact.interface.ts";
import * as contactModel from "./contact.model.ts";

export async function createContact(
  input: Pick<IContactMessage, "name" | "email" | "subject" | "message">,
  userId?: string,
) {
  const now = new Date();
  const message: IContactMessage = {
    ...input,
    userId: userId ? new ObjectId(userId) : null,
    status: "new",
    repliedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  const saved = await contactModel.insertContact(message);
  return {
    id: saved._id!.toString(),
    status: saved.status,
    createdAt: saved.createdAt,
  };
}

export async function getContacts(filters: ContactListFilters) {
  const query = filters.status ? { status: filters.status } : {};
  const { data, total } = await contactModel.listContacts(query, filters);
  return {
    data: data.map((item) => ({
      id: item._id!.toString(),
      name: item.name,
      email: item.email,
      subject: item.subject,
      message: item.message,
      status: item.status,
      userId: item.userId?.toString() ?? null,
      createdAt: item.createdAt,
    })),
    meta: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function updateContactStatus(id: string, status: ContactStatus) {
  const current = await contactModel.findContactById(id);
  if (!current) throw new AppError(404, "NOT_FOUND", "Contact message not found");
  if (
    !(
      (current.status === "new" && status === "read") ||
      (current.status === "read" && status === "resolved")
    )
  ) {
    throw new AppError(409, "CONFLICT", "Invalid contact message status transition");
  }
  const updated = await contactModel.updateContactStatus(id, status);
  if (!updated) throw new AppError(404, "NOT_FOUND", "Contact message not found");
  return {
    id: updated._id!.toString(),
    status: updated.status,
    repliedAt: updated.repliedAt,
  };
}
