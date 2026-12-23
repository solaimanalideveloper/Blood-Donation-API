import { getChatbotReply } from "./chatbot.service.js";
const message = (req, res) => {
    res.status(200).json({ data: getChatbotReply(req.body.message) });
};
export default { message };
