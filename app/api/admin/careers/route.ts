import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/session";

const openingSchema = z.object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(2000),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
});

export async function GET() {
    if (!(await getAdminFromRequest())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    try {
        const [openings, applications] = await Promise.all([
            prisma.jobOpening.findMany({ orderBy: { id: "asc" } }),
            prisma.jobApplication.findMany({ orderBy: { createdAt: "desc" } }),
        ]);
        return NextResponse.json({ openings, applications });
    } catch (error) {
        console.error("Error loading careers data:", error);
        return NextResponse.json({ error: "Failed to load" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    if (!(await getAdminFromRequest())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const parsed = openingSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ error: "Title and description are required" }, { status: 400 });
    }
    try {
        const { title, description, isActive, isFeatured } = parsed.data;
        const opening = await prisma.jobOpening.create({ data: { title, description, isActive, isFeatured } });
        return NextResponse.json(opening, { status: 201 });
    } catch (error) {
        console.error("Error creating job opening:", error);
        return NextResponse.json({ error: "Could not save. Is there already an opening with this title?" }, { status: 400 });
    }
}
