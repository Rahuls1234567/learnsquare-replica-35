import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEnquiryNotification } from "@/lib/mail";
import { dobError, resumeError, RESUME_MAX_BYTES } from "@/lib/careers";
import { matchesType, saveResume, deleteResume } from "@/lib/resume-storage";
import { EMAIL_RE, isValidPhone } from "@/lib/validation";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
    try {
        // Reject oversized bodies before reading them (the extra 64 KB covers the text fields).
        if (Number(request.headers.get("content-length")) > RESUME_MAX_BYTES + 64 * 1024) {
            return bad("Resume must be 5 MB or smaller", 413);
        }

        let form: FormData;
        try {
            form = await request.formData();
        } catch {
            return bad("Invalid form submission");
        }
        const text = (key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);

        // Honeypot: the field is hidden from people, so only bots fill it in.
        if (text("website", 200)) return NextResponse.json({ success: true }, { status: 201 });

        const openingId = Number(form.get("openingId"));
        const name = text("name", 100);
        const email = text("email", 200);
        const dob = text("dob", 10);
        const address = text("address", 500);
        const mobile = text("mobile", 20);
        const yearsOfExperience = Number(form.get("yearsOfExperience"));
        const comments = text("comments", 2000);
        const file = form.get("resume");
        const resume = file instanceof File ? file : null;

        if (!name || !address) return bad("Name and address are required");
        if (!EMAIL_RE.test(email)) return bad("Enter a valid email address");
        if (!isValidPhone(mobile)) return bad("Enter a valid 10-digit mobile number");
        if (!Number.isInteger(yearsOfExperience) || yearsOfExperience < 0 || yearsOfExperience > 60) {
            return bad("Enter years of experience from 0 to 60");
        }
        const invalid = dobError(dob) ?? resumeError(resume);
        if (invalid || !resume) return bad(invalid ?? "Resume is required");

        const opening = Number.isInteger(openingId)
            ? await prisma.jobOpening.findFirst({ where: { id: openingId, isActive: true } })
            : null;
        if (!opening) return bad("That position is no longer open. Please refresh the page.");

        const ext = resume.name.split(".").pop()!.toLowerCase();
        const bytes = Buffer.from(await resume.arrayBuffer());
        if (!matchesType(bytes, ext)) return bad(`That file is not a valid ${ext.toUpperCase()} document`);

        const resumeFile = await saveResume(bytes, ext);
        try {
            await prisma.jobApplication.create({
                data: {
                    role: opening.title,
                    name,
                    email,
                    dob: new Date(`${dob}T00:00:00Z`),
                    address,
                    mobile,
                    yearsOfExperience,
                    comments: comments || null,
                    resumeFile,
                    resumeName: resume.name.slice(-150),
                },
            });
        } catch (error) {
            await deleteResume(resumeFile);
            throw error;
        }

        // Send the email after replying, so the applicant is not kept waiting for it.
        after(() => sendEnquiryNotification({
            product: "Careers",
            subject: `New job application: ${opening.title} — ${name}`,
            heading: "New Job Application",
            file: { name: resume.name.slice(-150), content: bytes },
            fields: {
                Name: name,
                Position: opening.title,
                Email: email,
                Mobile: mobile,
                "Years of Experience": String(yearsOfExperience),
                "Date of Birth": dob,
                Address: address,
                Resume: "Attached. Also in the admin panel, under Careers",
                Message: comments,
            },
        }));

        return NextResponse.json({ success: true }, { status: 201 });
    } catch (error) {
        console.error("Error saving job application:", error);
        return bad("Internal Server Error", 500);
    }
}
