import assert from "node:assert/strict";
import { test } from "node:test";
import { getChatbotReply } from "./chatbot.service.js";
import { createRequestSchema } from "../donation/donation.validation.js";
import { profileUpdateSchema } from "../user/user.validation.js";
test("chatbot responds to known intents and falls back for unknown questions", () => {
    assert.equal(getChatbotReply("What blood groups are supported?").intent, "blood-groups");
    assert.equal(getChatbotReply("What are the eligibility rules?").intent, "eligibility");
    assert.equal(getChatbotReply("Tell me a joke").intent, "fallback");
});
test("donation request validation ignores client-supplied identity fields", () => {
    const result = createRequestSchema.parse({
        bloodGroup: "O+",
        district: "Dhaka",
        upazila: "Savar",
        units: 1,
        donorId: "000000000000000000000000",
        status: "done",
    });
    assert.equal("donorId" in result, false);
    assert.equal("status" in result, false);
});
test("profile updates reject identity and authorization fields", () => {
    assert.equal(profileUpdateSchema.safeParse({ role: "admin" }).success, false);
    assert.equal(profileUpdateSchema.safeParse({ availability: true }).success, true);
});
