import * as userService from "./user.service.js";
import { userIdParamsSchema, userListQuerySchema } from "./user.validation.js";
const getMe = async (req, res) => {
    const profile = await userService.getMyProfile(req.user.id, req.user.role);
    res.status(200).json({ data: profile });
};
const updateMe = async (req, res) => {
    const result = await userService.updateMyProfile(req.user.id, req.user.role, req.body);
    res.status(200).json({ data: result, message: "Profile updated" });
};
const getMyDonorProfile = async (req, res) => {
    const profile = await userService.getAdminDonorProfile(req.user.id);
    res.status(200).json({ data: profile });
};
const updateMyDonorProfile = async (req, res) => {
    const profile = await userService.updateAdminDonorProfile(req.user.id, req.body);
    res.status(200).json({ data: profile, message: "Donor profile updated" });
};
const listUsers = async (req, res) => {
    const result = await userService.getUsers(userListQuerySchema.parse(req.query));
    res.status(200).json(result);
};
const getUserDetails = async (req, res) => {
    const { id } = userIdParamsSchema.parse(req.params);
    const result = await userService.getAdminUserDetails(id);
    res.status(200).json({ data: result });
};
const updateUser = async (req, res) => {
    const { id } = userIdParamsSchema.parse(req.params);
    const result = await userService.updateUser(id, req.user.id, req.body);
    res.status(200).json({ data: result, message: "User updated" });
};
const deactivateUser = async (req, res) => {
    const { id } = userIdParamsSchema.parse(req.params);
    const result = await userService.deactivateUser(id, req.user.id);
    res.status(200).json(result);
};
export default {
    getMe,
    updateMe,
    getMyDonorProfile,
    updateMyDonorProfile,
    listUsers,
    getUserDetails,
    updateUser,
    deactivateUser,
};
