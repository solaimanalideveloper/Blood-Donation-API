import { ObjectId } from "mongodb";
import AppError from "../../utils/app-error.ts";
import type { HospitalListFilters, HospitalStatus } from "./hospital.interface.ts";
import * as hospitalModel from "./hospital.model.ts";

export async function getHospitals(filters: HospitalListFilters, isAdmin: boolean) {
  if (!isAdmin && filters.status !== "approved") {
    throw new AppError(403, "FORBIDDEN", "Only admins can view unapproved hospitals");
  }
  const { data, total } = await hospitalModel.listHospitals(filters);
  return {
    data: data.map((hospital) => ({
      id: hospital._id!.toString(),
      name: hospital.name,
      divisionId: hospital.divisionId,
      districtId: hospital.districtId,
      upazilaId: hospital.upazilaId,
      status: hospital.status,
    })),
    meta: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function addHospital(
  input: { name: string; divisionId: string; districtId: string; upazilaId: string },
  actor: { id: string; role: string },
) {
  const name = input.name.trim().replace(/\s+/g, " ");
  const nameNormalized = name.toLocaleLowerCase("en");
  const existing = await hospitalModel.findHospitalByNormalizedName(
    input.upazilaId,
    nameNormalized,
  );
  const status: HospitalStatus = actor.role === "admin" ? "approved" : "pending";

  if (existing && existing.status !== "rejected") {
    throw new AppError(409, "CONFLICT", "A hospital with this name already exists here");
  }
  if (existing?._id) {
    const resubmitted = await hospitalModel.resubmitHospital(
      existing._id,
      status,
      new ObjectId(actor.id),
    );
    if (!resubmitted) throw new AppError(404, "NOT_FOUND", "Hospital not found");
    await hospitalModel.recordHospitalAction(actor.id, existing._id, "hospital.resubmitted");
    return {
      id: resubmitted._id!.toString(),
      name: resubmitted.name,
      status: resubmitted.status,
      createdAt: resubmitted.createdAt,
    };
  }

  const now = new Date();
  const hospital = await hospitalModel.createHospital({
    name,
    nameNormalized,
    divisionId: input.divisionId,
    districtId: input.districtId,
    upazilaId: input.upazilaId,
    status,
    createdBy: new ObjectId(actor.id),
    createdAt: now,
    updatedAt: now,
  });
  await hospitalModel.recordHospitalAction(
    actor.id,
    hospital._id!,
    "hospital.created",
  );
  return {
    id: hospital._id!.toString(),
    name: hospital.name,
    status: hospital.status,
    createdAt: hospital.createdAt,
  };
}

export async function setHospitalStatus(id: string, status: HospitalStatus, actorId: string) {
  const hospital = await hospitalModel.updateHospitalStatus(id, status);
  if (!hospital) throw new AppError(404, "NOT_FOUND", "Hospital not found");
  await hospitalModel.recordHospitalAction(
    actorId,
    new ObjectId(id),
    `hospital.${status}`,
  );
  return {
    id: hospital._id!.toString(),
    name: hospital.name,
    status: hospital.status,
    updatedAt: hospital.updatedAt,
  };
}
