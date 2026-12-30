import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/session";

type Context = { params: Promise<{ id: string }> };

const updateSchema = z.object({
    title: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().min(1).max(2000).optional(),
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
});

export async function PUT(request: Request, { params }: Context) {
    if (!(await getAdminFromRequest())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const id = Number((await params).id);
    const parsed = updateSchema.safeParse(await request.json().catch(() => null));
    if (!Number.isInteger(id) || !parsed.success) {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    try {
        return NextResponse.json(await prisma.jobOpening.update({ where: { id }, data: parsed.data }));
    } catch (error) {
        console.error("Error updating job opening:", error);
        return NextResponse.json({ error: "Could not save. Is there already an opening with this title?" }, { status: 400 });
    }
}

export async function DELETE(_request: Request, { params }: Context) {
    if (!(await getAdminFromRequest())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const id = Number((await params).id);
    if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    try {
        await prisma.jobOpening.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting job opening:", error);
        return NextResponse.json({ error: "Failed to delete" }, { status: 400 });
    }
}
