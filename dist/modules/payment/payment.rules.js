import AppError from "../../utils/app-error.js";
const stripeMinorUnitMultipliers = {
    BDT: 100,
    USD: 100,
};
export function toStripeUnitAmount(amount, currency) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new AppError(400, "VALIDATION_ERROR", "The funding amount is invalid");
    }
    const normalizedCurrency = currency.toUpperCase();
    const multiplier = stripeMinorUnitMultipliers[normalizedCurrency];
    if (!multiplier) {
        throw new AppError(400, "VALIDATION_ERROR", "Checkout is only available for BDT and USD funding");
    }
    const unitAmount = amount * multiplier;
    if (!Number.isSafeInteger(unitAmount) || unitAmount > 99_999_999) {
        throw new AppError(400, "VALIDATION_ERROR", "The funding amount is too large");
    }
    return { currency: normalizedCurrency.toLowerCase(), unitAmount };
}
export function matchesStripeCheckoutPrice(amountTotal, currency, expected) {
    return amountTotal === expected.unitAmount && currency === expected.currency;
}
export function fundingStatusForPayment(status) {
    if (status === "paid" ||
        status === "failed" ||
        status === "refunded" ||
        status === "partially_refunded") {
        return status;
    }
    return null;
}
export function canTransitionPaymentStatus(current, next) {
    if (current === next)
        return true;
    if (current === "pending")
        return true;
    if (current === "failed")
        return next === "paid";
    if (current === "paid")
        return next === "refunded" || next === "partially_refunded";
    if (current === "partially_refunded")
        return next === "refunded";
    return false;
}
