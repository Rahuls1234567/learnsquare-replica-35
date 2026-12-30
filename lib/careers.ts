/** Shared between the public form and the API, so both enforce the same limits. */
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;
export const RESUME_EXTS = ["pdf", "doc", "docx"];
export const RESUME_ACCEPT = RESUME_EXTS.map((ext) => `.${ext}`).join(",");

export function resumeError(file: { name: string; size: number } | null | undefined): string | null {
    if (!file) return "Resume is required";
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!RESUME_EXTS.includes(ext)) return "Upload a PDF, DOC or DOCX file";
    if (file.size === 0) return "That file is empty";
    if (file.size > RESUME_MAX_BYTES) return "Resume must be 5 MB or smaller";
    return null;
}

/** `value` is an <input type="date"> string: YYYY-MM-DD. */
export function dobError(value: string): string | null {
    if (!value) return "Date of birth is required";
    const date = new Date(`${value}T00:00:00Z`);
    const isRealDate = /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(date.getTime()) && date.toISOString().startsWith(value);
    if (!isRealDate || date.getUTCFullYear() < 1900 || date.getTime() > Date.now()) return "Enter a valid date of birth";
    return null;
}
