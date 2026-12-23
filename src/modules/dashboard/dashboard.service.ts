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

  const usersByRole = { donor: 0, recipient: 0, hospital: 0, admin: 0 };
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
