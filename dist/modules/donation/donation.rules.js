export function canTransition(current, next) {
    return ((current === "pending" && ["inprogress", "canceled"].includes(next)) ||
        (current === "inprogress" && ["done", "canceled"].includes(next)));
}
