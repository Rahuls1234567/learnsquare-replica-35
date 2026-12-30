import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/session";
import { deleteResume } from "@/lib/resume-storage";

type Context = { params: Promise<{ id: string }> };

const updateSchema = z.object({
    isRead: z.boolean().optional(),
    remarks: z.string().max(5000).optional(),
});

export async function PATCH(request: Request, { params }: Context) {
    if (!(await getAdminFromRequest())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const id = Number((await params).id);
    const parsed = updateSchema.safeParse(await request.json().catch(() => null));
    if (!Number.isInteger(id) || !parsed.success) {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    try {
        return NextResponse.json(await prisma.jobApplication.update({ where: { id }, data: parsed.data }));
    } catch (error) {
        console.error("Error updating application:", error);
        return NextResponse.json({ error: "Failed to update" }, { status: 400 });
    }
}

export async function DELETE(_request: Request, { params }: Context) {
    if (!(await getAdminFromRequest())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const id = Number((await params).id);
    if (!Number.isInteger(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    try {
        const removed = await prisma.jobApplication.delete({ where: { id } });
        await deleteResume(removed.resumeFile);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting application:", error);
        return NextResponse.json({ error: "Failed to delete" }, { status: 400 });
    }
}
