import { accessTokenSecret } from "../../config/access-token.js";
import * as authService from "./auth.service.js";
import { createAccessToken } from "../../utils/access-token.js";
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
const signOut = async (req, res) => {
    const result = await authService.signOut(req.headers);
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
export default { signUp, signIn, signOut, passwordReset, getMe };
