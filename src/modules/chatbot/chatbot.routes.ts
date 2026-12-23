import { Router } from "express";
import validate from "../../middlewares/validate.ts";
import createRateLimiter from "../../utils/rate-limit.ts";
import chatbotController from "./chatbot.controller.ts";
import { chatbotMessageSchema } from "./chatbot.validation.ts";

export const chatbotRouter = Router();

chatbotRouter.post(
  "/message",
  createRateLimiter(60_000, 10, "Chatbot rate limit exceeded"),
  validate({ body: chatbotMessageSchema }),
  chatbotController.message,
);
