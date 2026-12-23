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
    console.error(error);
    res.status(500).json({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected error occurred",
        },
    });
};
export default errorHandler;
