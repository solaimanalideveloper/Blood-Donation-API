import * as donorSearchModel from "./donor-search.model.js";
export async function searchDonors(filters) {
    return donorSearchModel.searchDonorProfiles(filters);
}
