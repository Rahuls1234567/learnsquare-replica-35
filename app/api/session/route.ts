import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

/** Lets the UI notice that its `auth` cookie no longer has a valid session behind it. */
export async function GET() {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ email: session.email, isAdmin: session.isAdmin });
}
