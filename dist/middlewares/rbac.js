import AppError from "../utils/app-error.js";
export default function rbac(roles) {
    return (req, _res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            next(new AppError(403, "FORBIDDEN", "You do not have permission"));
            return;
        }
        next();
    };
}
