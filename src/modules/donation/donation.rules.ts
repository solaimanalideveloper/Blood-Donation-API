import type { DonationRequestStatus } from "./donation.interface.ts";

export function canTransition(
  current: DonationRequestStatus,
  next: DonationRequestStatus,
) {
  return (
    (current === "pending" && ["inprogress", "canceled"].includes(next)) ||
    (current === "inprogress" && ["done", "canceled"].includes(next))
  );
}
