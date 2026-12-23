import type { Request, Response } from "express";
import * as authService from "./auth.service.ts";

function setAuthCookies(res: Response, headers: Headers) {
  const cookies = headers.getSetCookie();
  if (cookies.length > 0) res.setHeader("set-cookie", cookies);
}

const signUp = async (req: Request, res: Response) => {
  const result = await authService.signUp(req.body, req.headers);
  setAuthCookies(res, result.headers);
  res.status(201).json({
    data: {
      userId: result.response.user.id,
      email: result.response.user.email,
      role: result.response.user.role,
    },
    message: "User registered",
  });
};

const signIn = async (req: Request, res: Response) => {
  const result = await authService.signIn(req.body, req.headers);
  setAuthCookies(res, result.headers);
  res.status(200).json({
    data: {
      userId: result.response.user.id,
      email: result.response.user.email,
      role: result.response.user.role,
    },
  });
};

const signOut = async (req: Request, res: Response) => {
  const result = await authService.signOut(req.headers);
  setAuthCookies(res, result.headers);
  res.status(200).json({ message: "Signed out" });
};

const passwordReset = async (req: Request, res: Response) => {
  await authService.requestPasswordReset(req.body.email);
  res.status(200).json({ message: "If email exists, reset link sent" });
};

const verifyEmail = async (req: Request, res: Response) => {
  const result = await authService.verifyEmail(
    req.query.token as string,
    req.query.callbackURL as string | undefined,
  );
  res.status(200).json({ data: result });
};

const getMe = (req: Request, res: Response) => {
  res.status(200).json({ data: req.user });
};

export default { signUp, signIn, signOut, passwordReset, verifyEmail, getMe };
