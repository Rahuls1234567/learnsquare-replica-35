import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

/**
 * Server-side login session: a signed, httpOnly cookie. This is the only thing
 * API routes trust. The separate `auth` cookie (lib/auth.ts) is readable and
 * writable by the browser, so it is used for showing/hiding UI and nothing else.
 */
export const SESSION_COOKIE = "session";
const MAX_AGE_SECONDS = 60 * 60 * 24;

export type Session = { id: number; email: string; isAdmin: boolean };

function secretKey(): Uint8Array {
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("SESSION_SECRET must be set to a random string of at least 32 characters");
    }
    return new TextEncoder().encode(secret);
}

export async function setSessionCookie(response: NextResponse, session: Session) {
    const token = await new SignJWT({ ...session })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(`${MAX_AGE_SECONDS}s`)
        .sign(secretKey());

    response.cookies.set(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: MAX_AGE_SECONDS,
    });
}

export async function getSession(): Promise<Session | null> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const key = secretKey();
    try {
        const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
        const { id, email, isAdmin } = payload;
        if (typeof id !== "number" || typeof email !== "string") return null;
        return { id, email, isAdmin: isAdmin === true };
    } catch {
        return null;
    }
}

export async function getAdminFromRequest(): Promise<Session | null> {
    const session = await getSession();
    return session?.isAdmin ? session : null;
}
