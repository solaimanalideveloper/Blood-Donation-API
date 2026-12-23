import type { ChatbotReply } from "./chatbot.interface.ts";

export function getChatbotReply(message: string): ChatbotReply {
  const text = message.toLowerCase();
  if (/eligible|eligibility|age|who can/.test(text)) {
    return {
      intent: "eligibility",
      response:
        "Eligible donors are generally 18-65 years old and in good health. A medical professional should confirm eligibility before donation.",
    };
  }
  if (/process|how.*donat|donation steps/.test(text)) {
    return {
      intent: "process",
      response:
        "Create a donation request, choose an approved hospital, and follow the hospital's instructions to schedule and complete your donation.",
    };
  }
  if (/blood group|blood type|compatible/.test(text)) {
    return {
      intent: "blood-groups",
      response:
        "The supported blood groups are A+, A-, B+, B-, AB+, AB-, O+, and O-. Hospital staff should confirm compatibility for each transfusion.",
    };
  }
  if (/district|upazila|location|near/.test(text)) {
    return {
      intent: "locations",
      response:
        "Use donor search to filter available donors by blood group, district, and upazila.",
    };
  }
  return {
    intent: "fallback",
    response:
      "I can help with donor eligibility, the donation process, blood groups, and location-based donor search.",
  };
}
