import donorService from "./donor.service.js";
const getAllDonors = async (req, res) => {
    const donors = await donorService.loadAllDonors();
    res.send({ data: donors });
};
export default {
    getAllDonors,
};
