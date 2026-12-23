import type { Request, Response } from "express";
import * as contactService from "./contact.service.ts";
import {
  contactIdParamsSchema,
  contactListQuerySchema,
} from "./contact.validation.ts";

const createContact = async (req: Request, res: Response) => {
  const data = await contactService.createContact(req.body, req.user?.id);
  res.status(201).json({ data, message: "Message received" });
};

const listContacts = async (req: Request, res: Response) => {
  const data = await contactService.getContacts(contactListQuerySchema.parse(req.query));
  res.status(200).json(data);
};

const updateContactStatus = async (req: Request, res: Response) => {
  const { id } = contactIdParamsSchema.parse(req.params);
  const data = await contactService.updateContactStatus(id, req.body.status);
  res.status(200).json({ data, message: "Status updated" });
};

export default { createContact, listContacts, updateContactStatus };
