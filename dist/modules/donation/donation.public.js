export function toPublicDonationRequest(request) {
    return {
        id: request._id.toString(),
        bloodGroup: request.bloodGroup,
        district: request.district,
        upazila: request.upazila,
        units: request.units,
        status: "pending",
        createdAt: request.createdAt,
    };
}
