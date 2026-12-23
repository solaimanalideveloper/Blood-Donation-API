import * as contactService from "./contact.service.js";
import { contactIdParamsSchema, contactListQuerySchema, } from "./contact.validation.js";
const createContact = async (req, res) => {
    const data = await contactService.createContact(req.body, req.user?.id);
    res.status(201).json({ data, message: "Message received" });
};
const listContacts = async (req, res) => {
    const data = await contactService.getContacts(contactListQuerySchema.parse(req.query));
    res.status(200).json(data);
};
const updateContactStatus = async (req, res) => {
    const { id } = contactIdParamsSchema.parse(req.params);
    const data = await contactService.updateContactStatus(id, req.body.status);
    res.status(200).json({ data, message: "Status updated" });
};
export default { createContact, listContacts, updateContactStatus };
