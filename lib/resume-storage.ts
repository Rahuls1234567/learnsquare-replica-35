import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import { basename, join } from "path";

/**
 * Resumes are personal data. They are kept outside `public/` and `media/`
 * (both are served to anyone) and only leave through the admin-only download route.
 */
const RESUME_DIR = join(process.cwd(), "private", "resumes");

/** First bytes each allowed type must start with, so a renamed file is rejected. */
const SIGNATURES: Record<string, number[]> = {
    pdf: [0x25, 0x50, 0x44, 0x46], // %PDF
    doc: [0xd0, 0xcf, 0x11, 0xe0],
    docx: [0x50, 0x4b, 0x03, 0x04], // zip
};

export function matchesType(bytes: Buffer, ext: string): boolean {
    return SIGNATURES[ext]?.every((byte, i) => bytes[i] === byte) ?? false;
}

export async function saveResume(bytes: Buffer, ext: string): Promise<string> {
    await mkdir(RESUME_DIR, { recursive: true });
    const fileName = `${randomUUID()}.${ext}`;
    await writeFile(join(RESUME_DIR, fileName), bytes);
    return fileName;
}

export const readResume = (fileName: string) => readFile(join(RESUME_DIR, basename(fileName)));

export const deleteResume = (fileName: string) => unlink(join(RESUME_DIR, basename(fileName))).catch(() => {});
