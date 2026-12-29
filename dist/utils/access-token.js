import { errors, SignJWT, jwtVerify } from "jose";
const ISSUER = "blood-donation-api";
const AUDIENCE = "blood-donation-client";
const ACCESS_TOKEN_TTL = "15m";
export async function createAccessToken(subject, secret) {
    return new SignJWT({})
        .setProtectedHeader({ alg: "HS256", typ: "JWT" })
        .setSubject(subject)
        .setIssuer(ISSUER)
        .setAudience(AUDIENCE)
        .setIssuedAt()
        .setExpirationTime(ACCESS_TOKEN_TTL)
        .sign(secret);
}
export async function verifyAccessToken(token, secret) {
    try {
        const { payload } = await jwtVerify(token, secret, {
            algorithms: ["HS256"],
            issuer: ISSUER,
            audience: AUDIENCE,
        });
        return payload.sub ?? null;
    }
    catch (error) {
        if (error instanceof errors.JOSEError)
            return null;
        throw error;
    }
}
