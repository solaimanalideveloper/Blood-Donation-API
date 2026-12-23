import { Router } from "express";
import validate from "../../middlewares/validate.js";
import createRateLimiter from "../../utils/rate-limit.js";
import chatbotController from "./chatbot.controller.js";
import { chatbotMessageSchema } from "./chatbot.validation.js";
export const chatbotRouter = Router();
chatbotRouter.post("/message", createRateLimiter(60_000, 10, "Chatbot rate limit exceeded"), validate({ body: chatbotMessageSchema }), chatbotController.message);
