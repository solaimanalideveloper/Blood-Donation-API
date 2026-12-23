import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import AppError from "../../utils/app-error.ts";
import { getOwnedHospitalIds } from "../../utils/hospital-access.ts";
import type {
  FundingActor,
  FundingFilters,
  FundingStatus,
  IFunding,
} from "./funding.interface.ts";
import * as fundingModel from "./funding.model.ts";
import { donationRequestsCollection } from "../donation/donation.model.ts";

export async function createFunding(
  input: { requestId: string; amount: number; currency: string; purpose?: string },
  actor: FundingActor,
) {
  const request = await donationRequestsCollection.findOne({
    _id: new ObjectId(input.requestId),
  });
  if (!request) throw new AppError(404, "NOT_FOUND", "Donation request not found");

  const existing = await fundingModel.findFundingForPayer(
    new ObjectId(input.requestId),
    new ObjectId(actor.id),
  );
  if (existing) {
    throw new AppError(409, "CONFLICT", "You already pledged funding for this request");
  }

  const now = new Date();
  const funding: IFunding = {
    requestId: new ObjectId(input.requestId),
    payerId: new ObjectId(actor.id),
    amount: input.amount,
    currency: input.currency.toUpperCase(),
    purpose: input.purpose ?? null,
    status: "pledged",
    relatedPaymentId: null,
    createdAt: now,
    updatedAt: now,
  };
  const inserted = await fundingModel.insertFunding(funding);
  return {
    id: inserted._id!.toString(),
    requestId: inserted.requestId.toString(),
    payerId: inserted.payerId.toString(),
    amount: inserted.amount,
    status: inserted.status,
    currency: inserted.currency,
    createdAt: inserted.createdAt,
  };
}

async function roleScopedQuery(actor: FundingActor) {
  if (actor.role === "admin") return {};
  if (actor.role !== "hospital") return { payerId: new ObjectId(actor.id) };
  const hospitalIds = await getOwnedHospitalIds(actor.id);
  const requests = await donationRequestsCollection
    .find({ hospitalId: { $in: hospitalIds } }, { projection: { _id: 1 } })
    .toArray();
  return { requestId: { $in: requests.map((request) => request._id) } };
}

export async function getFundingList(filters: FundingFilters, actor: FundingActor) {
  const clauses: Record<string, unknown>[] = [await roleScopedQuery(actor)];
  if (filters.requestId) clauses.push({ requestId: new ObjectId(filters.requestId) });
  if (filters.status) clauses.push({ status: filters.status });
  if (filters.payerId && actor.role === "admin") {
    clauses.push({ payerId: new ObjectId(filters.payerId) });
  }
  const query = { $and: clauses };

  const { data, total } = await fundingModel.listFunding(query, filters);
  return {
    data: data.map((item) => ({
      ...item,
      id: item._id!.toString(),
      requestId: item.requestId.toString(),
      payerId: item.payerId.toString(),
      relatedPaymentId: item.relatedPaymentId?.toString() ?? null,
    })),
    meta: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function getFunding(id: string, actor: FundingActor) {
  const funding = await fundingModel.findFundingById(id);
  if (!funding) throw new AppError(404, "NOT_FOUND", "Funding record not found");

  let canView = actor.role === "admin" || funding.payerId.toString() === actor.id;
  if (actor.role === "hospital" && !canView) {
    const request = await donationRequestsCollection.findOne({
      _id: funding.requestId,
      hospitalId: { $in: await getOwnedHospitalIds(actor.id) },
    });
    canView = Boolean(request);
  }
  if (!canView) throw new AppError(403, "FORBIDDEN", "You cannot access this funding record");

  return {
    ...funding,
    id: funding._id!.toString(),
    requestId: funding.requestId.toString(),
    payerId: funding.payerId.toString(),
    relatedPaymentId: funding.relatedPaymentId?.toString() ?? null,
  };
}

export async function setFundingStatus(
  id: string,
  status: FundingStatus,
  actor: FundingActor,
) {
  const funding = await fundingModel.findFundingById(id);
  if (!funding) throw new AppError(404, "NOT_FOUND", "Funding record not found");
  if (actor.role !== "admin" && funding.payerId.toString() !== actor.id) {
    throw new AppError(403, "FORBIDDEN", "You cannot update this funding record");
  }

  const payment = funding.relatedPaymentId
    ? await db.collection("payments").findOne({ _id: funding.relatedPaymentId })
    : null;
  const validVerifiedStatus =
    (status === "paid" && payment?.status === "paid") ||
    (status === "failed" && payment?.status === "failed") ||
    (status === "refunded" && payment?.status === "refunded");
  if (!validVerifiedStatus) {
    throw new AppError(
      409,
      "CONFLICT",
      "Funding status can only follow a verified payment webhook",
    );
  }

  const updated = await fundingModel.updateFunding(funding._id!, status);
  return {
    id: updated!._id!.toString(),
    status: updated!.status,
    relatedPaymentId: updated!.relatedPaymentId?.toString() ?? null,
    updatedAt: updated!.updatedAt,
  };
}
