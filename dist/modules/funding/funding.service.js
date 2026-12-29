import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
import AppError from "../../utils/app-error.js";
import { getOwnedHospitalIds } from "../../utils/hospital-access.js";
import * as fundingModel from "./funding.model.js";
import { donationRequestsCollection } from "../donation/donation.model.js";
export async function createFunding(input, actor) {
    const request = await donationRequestsCollection.findOne({
        _id: new ObjectId(input.requestId),
    });
    if (!request)
        throw new AppError(404, "NOT_FOUND", "Donation request not found");
    const existing = await fundingModel.findFundingForPayer(new ObjectId(input.requestId), new ObjectId(actor.id));
    if (existing) {
        throw new AppError(409, "CONFLICT", "You already pledged funding for this request");
    }
    const now = new Date();
    const funding = {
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
        id: inserted._id.toString(),
        requestId: inserted.requestId.toString(),
        payerId: inserted.payerId.toString(),
        amount: inserted.amount,
        status: inserted.status,
        currency: inserted.currency,
        createdAt: inserted.createdAt,
    };
}
async function roleScopedQuery(actor) {
    if (actor.role === "admin")
        return {};
    if (actor.role !== "hospital")
        return { payerId: new ObjectId(actor.id) };
    const hospitalIds = await getOwnedHospitalIds(actor.id);
    const requests = await donationRequestsCollection
        .find({ hospitalId: { $in: hospitalIds } }, { projection: { _id: 1 } })
        .toArray();
    return { requestId: { $in: requests.map((request) => request._id) } };
}
async function getAdminFundingDetails(items) {
    const payerIds = [...new Map(items.map((item) => [item.payerId.toString(), item.payerId])).values()];
    const requestIds = [...new Map(items.map((item) => [item.requestId.toString(), item.requestId])).values()];
    const fundingIds = items.flatMap((item) => item._id ? [item._id] : []);
    const [requests, payments] = await Promise.all([
        db.collection("donationRequests")
            .find({ _id: { $in: requestIds } }, {
            projection: {
                bloodGroup: 1,
                district: 1,
                upazila: 1,
                units: 1,
                status: 1,
                recipientId: 1,
                recipientName: 1,
                contactNumber: 1,
                hospitalId: 1,
                hospitalName: 1,
                address: 1,
            },
        })
            .toArray(),
        db.collection("payments")
            .find({ fundingId: { $in: fundingIds } }, { projection: { fundingId: 1, status: 1, verifiedAt: 1 } })
            .toArray(),
    ]);
    const hospitalIds = [...new Map(requests.flatMap((request) => request.hospitalId
            ? [[request.hospitalId.toString(), request.hospitalId]]
            : [])).values()];
    const relatedUserIds = [...new Map([
            ...payerIds.map((id) => [id.toString(), id]),
            ...requests.flatMap((request) => [request.recipientId, request.hospitalId]
                .flatMap((id) => id ? [[id.toString(), id]] : [])),
        ]).values()];
    const [users, hospitals, hospitalProfiles] = await Promise.all([
        db.collection("users")
            .find({ _id: { $in: relatedUserIds } }, { projection: { name: 1, email: 1 } })
            .toArray(),
        db.collection("hospitals")
            .find({ _id: { $in: hospitalIds } }, { projection: { name: 1, email: 1, phone: 1, address: 1 } })
            .toArray(),
        db.collection("hospitalProfiles")
            .find({ userId: { $in: hospitalIds } }, { projection: { userId: 1, hospitalName: 1, contact: 1 } })
            .toArray(),
    ]);
    const userById = new Map(users.map((user) => [user._id.toString(), user]));
    const requestById = new Map(requests.map((request) => [request._id.toString(), request]));
    const hospitalById = new Map(hospitals.map((hospital) => [hospital._id.toString(), hospital]));
    const hospitalProfileByUserId = new Map(hospitalProfiles.map((profile) => [profile.userId.toString(), profile]));
    const paymentByFundingId = new Map(payments.map((payment) => [payment.fundingId.toString(), payment]));
    return new Map(items.map((item) => {
        const request = requestById.get(item.requestId.toString());
        const payment = item._id ? paymentByFundingId.get(item._id.toString()) : undefined;
        const recipient = request?.recipientId
            ? userById.get(request.recipientId.toString())
            : undefined;
        const hospitalId = request?.hospitalId?.toString();
        const hospital = hospitalId ? hospitalById.get(hospitalId) : undefined;
        const hospitalProfile = hospitalId
            ? hospitalProfileByUserId.get(hospitalId)
            : undefined;
        const hospitalUser = hospitalId ? userById.get(hospitalId) : undefined;
        return [
            item._id.toString(),
            {
                payer: (() => {
                    const payer = userById.get(item.payerId.toString());
                    return payer ? { name: payer.name ?? null, email: payer.email ?? null } : null;
                })(),
                request: request
                    ? {
                        bloodGroup: request.bloodGroup,
                        district: request.district,
                        upazila: request.upazila,
                        units: request.units,
                        status: request.status,
                    }
                    : null,
                recipient: request
                    ? {
                        name: request.recipientName ?? recipient?.name ?? null,
                        email: recipient?.email ?? null,
                        phone: request.contactNumber ?? null,
                    }
                    : null,
                hospital: request?.hospitalId
                    ? {
                        name: request.hospitalName ??
                            hospitalProfile?.hospitalName ??
                            hospital?.name ??
                            null,
                        email: hospital?.email ?? hospitalUser?.email ?? null,
                        phone: hospital?.phone ?? hospitalProfile?.contact ?? null,
                        address: request.address ?? hospital?.address ?? null,
                    }
                    : null,
                payment: payment
                    ? { status: payment.status, verifiedAt: payment.verifiedAt }
                    : null,
            },
        ];
    }));
}
export async function getFundingList(filters, actor) {
    const clauses = [await roleScopedQuery(actor)];
    if (filters.requestId)
        clauses.push({ requestId: new ObjectId(filters.requestId) });
    if (filters.status)
        clauses.push({ status: filters.status });
    if (filters.payerId && actor.role === "admin") {
        clauses.push({ payerId: new ObjectId(filters.payerId) });
    }
    const query = { $and: clauses };
    const { data, total } = await fundingModel.listFunding(query, filters);
    const adminDetails = actor.role === "admin"
        ? await getAdminFundingDetails(data)
        : null;
    return {
        data: data.map((item) => ({
            ...item,
            id: item._id.toString(),
            requestId: item.requestId.toString(),
            payerId: item.payerId.toString(),
            relatedPaymentId: item.relatedPaymentId?.toString() ?? null,
            ...(adminDetails?.get(item._id.toString()) ?? {}),
        })),
        meta: {
            page: filters.page,
            limit: filters.limit,
            total,
            totalPages: Math.ceil(total / filters.limit),
        },
    };
}
export async function getFunding(id, actor) {
    const funding = await fundingModel.findFundingById(id);
    if (!funding)
        throw new AppError(404, "NOT_FOUND", "Funding record not found");
    let canView = actor.role === "admin" || funding.payerId.toString() === actor.id;
    if (actor.role === "hospital" && !canView) {
        const request = await donationRequestsCollection.findOne({
            _id: funding.requestId,
            hospitalId: { $in: await getOwnedHospitalIds(actor.id) },
        });
        canView = Boolean(request);
    }
    if (!canView)
        throw new AppError(403, "FORBIDDEN", "You cannot access this funding record");
    return {
        ...funding,
        id: funding._id.toString(),
        requestId: funding.requestId.toString(),
        payerId: funding.payerId.toString(),
        relatedPaymentId: funding.relatedPaymentId?.toString() ?? null,
    };
}
export async function setFundingStatus(id, status, actor) {
    const funding = await fundingModel.findFundingById(id);
    if (!funding)
        throw new AppError(404, "NOT_FOUND", "Funding record not found");
    if (actor.role !== "admin" && funding.payerId.toString() !== actor.id) {
        throw new AppError(403, "FORBIDDEN", "You cannot update this funding record");
    }
    const payment = funding.relatedPaymentId
        ? await db.collection("payments").findOne({ _id: funding.relatedPaymentId })
        : null;
    const validVerifiedStatus = (status === "paid" && payment?.status === "paid") ||
        (status === "failed" && payment?.status === "failed") ||
        (status === "refunded" && payment?.status === "refunded") ||
        (status === "partially_refunded" && payment?.status === "partially_refunded");
    if (!validVerifiedStatus) {
        throw new AppError(409, "CONFLICT", "Funding status can only follow a verified payment webhook");
    }
    const updated = await fundingModel.updateFunding(funding._id, status);
    return {
        id: updated._id.toString(),
        status: updated.status,
        relatedPaymentId: updated.relatedPaymentId?.toString() ?? null,
        updatedAt: updated.updatedAt,
    };
}
