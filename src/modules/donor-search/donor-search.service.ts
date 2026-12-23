import * as donorSearchModel from "./donor-search.model.ts";
import type { DonorSearchFilters } from "./donor-search.interface.ts";

export async function searchDonors(filters: DonorSearchFilters) {
  return donorSearchModel.searchDonorProfiles(filters);
}
