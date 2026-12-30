import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const openings = await prisma.jobOpening.findMany({
            where: { isActive: true },
            // Featured openings come last: they are shown full width under the grid.
            orderBy: [{ isFeatured: "asc" }, { id: "asc" }],
            select: { id: true, title: true, description: true, isFeatured: true },
        });
        return NextResponse.json(openings);
    } catch (error) {
        console.error("Error listing job openings:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
