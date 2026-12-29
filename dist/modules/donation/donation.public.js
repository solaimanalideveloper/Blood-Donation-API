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
export function toFundableDonationRequest(request) {
    return {
        id: request._id.toString(),
        bloodGroup: request.bloodGroup,
        district: request.district,
        upazila: request.upazila,
        units: request.units,
        status: request.status,
        createdAt: request.createdAt,
    };
}
export function toVolunteerDonationRequest(request, canBeMarkedDone) {
    return {
        id: request._id.toString(),
        recipientName: request.recipientName,
        bloodGroup: request.bloodGroup,
        district: request.district,
        upazila: request.upazila,
        units: request.units,
        status: request.status,
        canBeMarkedDone,
        donationDate: request.donationDate,
        donationTime: request.donationTime,
        createdAt: request.createdAt,
    };
}
