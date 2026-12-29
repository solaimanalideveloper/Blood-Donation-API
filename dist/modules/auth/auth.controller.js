import { fromNodeHeaders } from "better-auth/node";
import { accessTokenSecret } from "../../config/access-token.js";
import { frontendOrigin } from "../../config/env.js";
import { getSessionAuthenticatedUser } from "../../middlewares/auth.js";
import * as authService from "./auth.service.js";
import { createAccessToken } from "../../utils/access-token.js";
import AppError from "../../utils/app-error.js";
function setAuthCookies(res, headers) {
    const cookies = headers.getSetCookie();
    if (cookies.length > 0)
        res.setHeader("set-cookie", cookies);
}
const signUp = async (req, res) => {
    const result = await authService.signUp(req.body, req.headers);
    setAuthCookies(res, result.headers);
    const accessToken = await createAccessToken(result.response.user.id, accessTokenSecret);
    res.status(201).json({
        data: {
            userId: result.response.user.id,
            email: result.response.user.email,
            role: result.response.user.role,
            accessToken,
        },
        message: "User registered",
    });
};
const signIn = async (req, res) => {
    const result = await authService.signIn(req.body, req.headers);
    setAuthCookies(res, result.headers);
    const accessToken = await createAccessToken(result.response.user.id, accessTokenSecret);
    res.status(200).json({
        data: {
            userId: result.response.user.id,
            email: result.response.user.email,
            role: result.response.user.role,
            accessToken,
        },
    });
};
const refresh = async (req, res) => {
    if (req.get("origin") !== frontendOrigin) {
        throw new AppError(403, "FORBIDDEN", "Request origin is not allowed");
    }
    const headers = fromNodeHeaders(req.headers);
    headers.delete("authorization");
    const user = await getSessionAuthenticatedUser(headers);
    if (!user)
        throw new AppError(401, "UNAUTHORIZED", "Authentication is required");
    const accessToken = await createAccessToken(user.id, accessTokenSecret);
    res.status(200).json({ data: { accessToken } });
};
const signOut = async (req, res) => {
    const headers = { ...req.headers };
    delete headers.authorization;
    const result = await authService.signOut(headers);
    setAuthCookies(res, result.headers);
    res.status(200).json({ message: "Signed out" });
};
const passwordReset = async (req, res) => {
    await authService.requestPasswordReset(req.body.email);
    res.status(200).json({ message: "If email exists, reset link sent" });
};
const getMe = (req, res) => {
    res.status(200).json({ data: req.user });
};
export default { signUp, signIn, refresh, signOut, passwordReset, getMe };
