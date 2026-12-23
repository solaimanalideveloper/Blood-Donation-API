import type { Request, Response } from "express";
import { getChatbotReply } from "./chatbot.service.ts";

const message = (req: Request, res: Response) => {
  res.status(200).json({ data: getChatbotReply(req.body.message) });
};

export default { message };
