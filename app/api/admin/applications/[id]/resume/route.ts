import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/session";
import { readResume } from "@/lib/resume-storage";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    if (!(await getAdminFromRequest())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const id = Number((await params).id);
    const application = Number.isInteger(id)
        ? await prisma.jobApplication.findUnique({ where: { id } })
        : null;
    if (!application) return NextResponse.json({ error: "Not found" }, { status: 404 });

    try {
        const bytes = await readResume(application.resumeFile);
        // Always a download: an applicant's file is never rendered inside the site.
        return new NextResponse(new Uint8Array(bytes), {
            headers: {
                "Content-Type": "application/octet-stream",
                "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(application.resumeName)}`,
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": "private, no-store",
            },
        });
    } catch {
        return NextResponse.json({ error: "Resume file is missing on the server" }, { status: 404 });
    }
}
