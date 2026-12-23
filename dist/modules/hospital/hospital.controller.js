import * as hospitalService from "./hospital.service.js";
import { hospitalIdParamsSchema, hospitalListQuerySchema, } from "./hospital.validation.js";
const listHospitals = async (req, res) => {
    const filters = hospitalListQuerySchema.parse(req.query);
    const result = await hospitalService.getHospitals(filters, req.user?.role === "admin");
    res.status(200).json(result);
};
const createHospital = async (req, res) => {
    const result = await hospitalService.addHospital(req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    res.status(201).json({ data: result });
};
const updateHospitalStatus = async (req, res) => {
    const { id } = hospitalIdParamsSchema.parse(req.params);
    const result = await hospitalService.setHospitalStatus(id, req.body.status, req.user.id);
    res.status(200).json({ data: result });
};
export default { listHospitals, createHospital, updateHospitalStatus };
