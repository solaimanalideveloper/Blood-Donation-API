import type { ObjectId } from "mongodb";

export type ContactStatus = "new" | "read" | "resolved";

export interface IContactMessage {
  _id?: ObjectId;
  name: string;
  email: string;
  subject: string;
  message: string;
  userId: ObjectId | null;
  status: ContactStatus;
  repliedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContactListFilters {
  page: number;
  limit: number;
  sortBy: "createdAt";
  sortOrder: "asc" | "desc";
  status?: ContactStatus;
}
