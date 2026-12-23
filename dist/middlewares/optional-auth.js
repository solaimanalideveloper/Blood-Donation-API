import { fromNodeHeaders } from "better-auth/node";
import { getAuthenticatedUser } from "./auth.js";
const optionalAuth = async (req, _res, next) => {
    const user = await getAuthenticatedUser(fromNodeHeaders(req.headers));
    if (user)
        req.user = user;
    next();
};
export default optionalAuth;
