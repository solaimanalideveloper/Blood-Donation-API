export interface ChatbotReply {
  response: string;
  intent: "eligibility" | "process" | "blood-groups" | "locations" | "fallback";
}
