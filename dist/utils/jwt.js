// src/utils/jwt.ts
import { SignJWT, jwtVerify } from "jose";
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "default_secret");
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
export const signToken = async (payload) => {
    return await new SignJWT(payload)
        .setProtectedHeader({ alg: "HS256" })
        .setExpirationTime(EXPIRES_IN)
        .sign(JWT_SECRET);
};
export const verifyToken = async (token) => {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload;
};
