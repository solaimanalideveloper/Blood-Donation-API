import { ObjectId } from "mongodb";
import AppError from "../../utils/app-error.ts";
import { getOwnedHospitalIds } from "../../utils/hospital-access.ts";
import type {
  DashboardActor,
  DashboardFilters,
} from "./dashboard.interface.ts";
import * as dashboardModel from "./dashboard.model.ts";
import { donationRequestsCollection } from "../donation/donation.model.ts";

function dateFilter(filters: DashboardFilters) {
  if (!filters.startDate && !filters.endDate) return {};
  return {
    createdAt: {
      ...(filters.startDate ? { $gte: new Date(`${filters.startDate}T00:00:00.000Z`) } : {}),
      ...(filters.endDate ? { $lte: new Date(`${filters.endDate}T23:59:59.999Z`) } : {}),
    },
  };
}

export async function getStats(filters: DashboardFilters, actor: DashboardActor) {
  const requestFilter: Record<string, unknown> = dateFilter(filters);
  const donationFilter: Record<string, unknown> = dateFilter(filters);
  const inventoryFilter: Record<string, unknown> = {};

  if (actor.role === "donor") {
    requestFilter.donorId = new ObjectId(actor.id);
    donationFilter.donorId = new ObjectId(actor.id);
  } else if (actor.role === "recipient") {
    requestFilter.recipientId = new ObjectId(actor.id);
    const recipientRequests = await donationRequestsCollection
      .find({ recipientId: new ObjectId(actor.id) }, { projection: { _id: 1 } })
      .toArray();
    donationFilter.requestId = { $in: recipientRequests.map((item) => item._id) };
  } else if (actor.role === "hospital") {
    const hospitalIds = await getOwnedHospitalIds(actor.id);
    requestFilter.hospitalId = { $in: hospitalIds };
    donationFilter.hospitalId = { $in: hospitalIds };
    inventoryFilter.hospitalId = { $in: hospitalIds };
  } else if (filters.hospitalId) {
    const hospitalId = new ObjectId(filters.hospitalId);
    requestFilter.hospitalId = hospitalId;
    donationFilter.hospitalId = hospitalId;
    inventoryFilter.hospitalId = hospitalId;
  }

  const [requestGroups, totalRequests, totalDonations, totalUnits, lowStockAlerts, roleGroups] =
    await Promise.all([
      dashboardModel.requestsByStatus(requestFilter),
      dashboardModel.countRequests(requestFilter),
      dashboardModel.countDonations(donationFilter),
      dashboardModel.sumDonatedUnits(donationFilter),
      dashboardModel.countLowStock(inventoryFilter),
      actor.role === "admin" ? dashboardModel.usersByRole() : Promise.resolve([]),
    ]);

  const requestsByStatus = {
    pending: 0,
    inprogress: 0,
    done: 0,
    canceled: 0,
  };
  for (const group of requestGroups) {
    if (group._id in requestsByStatus) {
      requestsByStatus[group._id as keyof typeof requestsByStatus] = group.count;
    }
  }

  const usersByRole = { donor: 0, recipient: 0, hospital: 0, volunteer: 0, admin: 0 };
  if (actor.role === "admin") {
    for (const group of roleGroups) {
      if (group._id in usersByRole) {
        usersByRole[group._id as keyof typeof usersByRole] = group.count;
      }
    }
  } else {
    usersByRole[actor.role] = 1;
  }

  return {
    requestsByStatus,
    totalRequests,
    totalDonations,
    totalUnits,
    usersByRole,
    lowStockAlerts,
  };
}

type VolunteerTrendPeriod = "daily" | "weekly" | "monthly";

function bucketStart(date: Date, period: VolunteerTrendPeriod) {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  if (period === "daily") return start;
  if (period === "weekly") {
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    return start;
  }
  start.setUTCDate(1);
  return start;
}

function shiftBucket(date: Date, period: VolunteerTrendPeriod, amount: number) {
  const shifted = new Date(date);
  if (period === "daily") shifted.setUTCDate(shifted.getUTCDate() + amount);
  else if (period === "weekly") shifted.setUTCDate(shifted.getUTCDate() + amount * 7);
  else shifted.setUTCMonth(shifted.getUTCMonth() + amount);
  return shifted;
}

export async function getVolunteerOverview(period: VolunteerTrendPeriod) {
  const now = new Date();
  const dhakaNow = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const bucketCount = period === "daily" ? 7 : period === "weekly" ? 8 : 12;
  const latestBucket = bucketStart(dhakaNow, period);
  const firstLocalBucket = shiftBucket(latestBucket, period, -(bucketCount - 1));
  const from = new Date(firstLocalBucket.getTime() - 6 * 60 * 60 * 1000);
  const [totalDonors, totalRequests, fundingByCurrency, requestGroups] = await Promise.all([
    dashboardModel.countDonors(),
    dashboardModel.countRequests({}),
    dashboardModel.paidFundingByCurrency(),
    dashboardModel.requestCountsByPeriod(from, now, period),
  ]);
  const countsByDate = new Map(
    requestGroups.map((group) => [group._id.toISOString(), group.count]),
  );

  return {
    totalDonors,
    totalRequests,
    fundingByCurrency: fundingByCurrency.map(({ _id, total }) => ({
      currency: _id,
      total,
    })),
    period,
    trends: Array.from({ length: bucketCount }, (_, index) => {
      const date = new Date(
        shiftBucket(firstLocalBucket, period, index).getTime() - 6 * 60 * 60 * 1000,
      );
      return { date: date.toISOString(), count: countsByDate.get(date.toISOString()) ?? 0 };
    }),
  };
}

export async function getAdminOverview(period: VolunteerTrendPeriod) {
  const now = new Date();
  const dhakaNow = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const bucketCount = period === "daily" ? 7 : period === "weekly" ? 8 : 12;
  const latestBucket = bucketStart(dhakaNow, period);
  const firstLocalBucket = shiftBucket(latestBucket, period, -(bucketCount - 1));
  const from = new Date(firstLocalBucket.getTime() - 6 * 60 * 60 * 1000);
  const [
    totalDonors,
    totalRequests,
    totalFundingBdt,
    requestGroups,
    recentRequests,
    recentUsers,
  ] = await Promise.all([
    dashboardModel.countDonors(),
    dashboardModel.countRequests({}),
    dashboardModel.paidFundingBdt(),
    dashboardModel.requestCountsByPeriod(from, now, period),
    dashboardModel.recentAdminRequests(6),
    dashboardModel.recentAdminUsers(6),
  ]);
  const countsByDate = new Map(
    requestGroups.map((group) => [group._id.toISOString(), group.count]),
  );
  return {
    totalDonors,
    totalRequests,
    totalFundingBdt,
    period,
    trends: Array.from({ length: bucketCount }, (_, index) => {
      const date = new Date(
        shiftBucket(firstLocalBucket, period, index).getTime() - 6 * 60 * 60 * 1000,
      );
      return {
        date: date.toISOString(),
        count: countsByDate.get(date.toISOString()) ?? 0,
      };
    }),
    recentRequests: recentRequests.map((request) => ({
      ...request,
      id: request._id.toString(),
      donorName: request.donorSnapshot?.name ?? request.donorName ?? null,
      donorEmail: request.donorSnapshot?.email ?? request.donorEmail ?? null,
    })),
    recentUsers: recentUsers.map((user) => ({
      id: user._id.toString(),
      name: user.name ?? null,
      email: user.email,
      avatarUrl: user.avatarUrl ?? null,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    })),
  };
}

export async function getInventorySummary(
  filters: DashboardFilters,
  actor: DashboardActor,
) {
  const query: Record<string, unknown> = {};
  if (filters.bloodGroup) query.bloodGroup = filters.bloodGroup;

  if (actor.role === "hospital") {
    query.hospitalId = { $in: await getOwnedHospitalIds(actor.id) };
  }
  if (actor.role === "admin" && filters.hospitalId) {
    query.hospitalId = new ObjectId(filters.hospitalId);
  }
  if (actor.role !== "admin" && actor.role !== "hospital" && filters.hospitalId) {
    throw new AppError(403, "FORBIDDEN", "You cannot view a hospital-specific inventory");
  }

  const inventory = await dashboardModel.listInventory(query);
  const hospitalNames = await dashboardModel.findHospitalNames(
    inventory.map((item) => item.hospitalId),
  );
  return inventory.map((item) => ({
    hospitalId: item.hospitalId.toString(),
    hospitalName: hospitalNames.get(item.hospitalId.toString()) ?? "Hospital",
    bloodGroup: item.bloodGroup,
    units: item.units,
    expiryDate: item.expiryDate,
    lowStock: item.units <= item.lowStockThreshold,
  }));
}
