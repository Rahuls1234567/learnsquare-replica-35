import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/session";

export async function GET(request: Request) {
    try {
        const auth = await getAdminFromRequest();
        if (!auth) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const entries = await prisma.websiteContent.findMany({
            orderBy: { contentKey: "asc" },
            select: { id: true, contentKey: true, pageName: true, updatedAt: true },
        });

        return NextResponse.json(entries);
    } catch (error) {
        console.error("Content list error:", error);
        return NextResponse.json({ error: "Failed to fetch content" }, { status: 500 });
    }
}
