import type { ObjectId } from "mongodb";
import type { UserRole } from "../auth/auth.interface.ts";

export type AppointmentStatus = "scheduled" | "completed" | "canceled" | "no-show";

export interface IAppointment {
  _id?: ObjectId;
  donorId: ObjectId;
  hospitalId: ObjectId;
  requestId: ObjectId | null;
  slotTime: Date;
  status: AppointmentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface AppointmentActor {
  id: string;
  role: UserRole;
}
