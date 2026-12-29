import AppError from "../utils/app-error.js";
const errorHandler = (error, _req, res, _next) => {
    if (error instanceof AppError) {
        res.status(error.statusCode).json({
            error: {
                code: error.code,
                message: error.message,
                ...(error.details ? { details: error.details } : {}),
            },
        });
        return;
    }
    if (error?.code === 11000) {
        res.status(409).json({
            error: { code: "CONFLICT", message: "A record with this value already exists" },
        });
        return;
    }
    if (error?.type === "entity.too.large") {
        res.status(413).json({
            error: { code: "VALIDATION_ERROR", message: "The uploaded file must be 5 MB or smaller" },
        });
        return;
    }
    console.error(error);
    res.status(500).json({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected error occurred",
        },
    });
};
export default errorHandler;
