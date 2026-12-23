import * as inventoryService from "./inventory.service.js";
import { inventoryIdParamsSchema } from "./inventory.validation.js";
const listInventory = async (req, res) => {
    const data = await inventoryService.listInventory({
        id: req.user.id,
        role: req.user.role,
    });
    res.status(200).json({ data });
};
const addInventory = async (req, res) => {
    const data = await inventoryService.addInventory(req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    res.status(201).json({ data });
};
const adjustInventory = async (req, res) => {
    const { id } = inventoryIdParamsSchema.parse(req.params);
    const data = await inventoryService.changeInventory(id, req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    res.status(200).json({ data });
};
export default { listInventory, addInventory, adjustInventory };
