import AppError from "../utils/app-error.js";
export default function validate(schemas) {
    return (req, _res, next) => {
        for (const part of ["body", "params", "query"]) {
            const schema = schemas[part];
            if (!schema)
                continue;
            const result = schema.safeParse(req[part]);
            if (!result.success) {
                next(new AppError(400, "VALIDATION_ERROR", "Invalid request data", result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                }))));
                return;
            }
            if (part === "body")
                req.body = result.data;
        }
        next();
    };
}
