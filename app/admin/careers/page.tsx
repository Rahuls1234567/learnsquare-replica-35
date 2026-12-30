"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Edit2, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { getAuthFromCookie } from "@/lib/auth";

type Opening = { id: number; title: string; description: string; isActive: boolean; isFeatured: boolean };

type Application = {
    id: number;
    role: string;
    name: string;
    email: string;
    dob: string;
    address: string;
    mobile: string;
    yearsOfExperience: number | null;
    comments: string | null;
    resumeName: string;
    remarks: string | null;
    isRead: boolean;
    createdAt: string;
};

type Draft = { id?: number; title: string; description: string; isActive: boolean; isFeatured: boolean };

const NEW_DRAFT: Draft = { title: "", description: "", isActive: true, isFeatured: false };

const formatDate = (value: string, timeZone = "Asia/Kolkata") =>
    new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone });

export default function AdminCareersPage() {
    const router = useRouter();
    const [tab, setTab] = useState<"applications" | "openings">("applications");
    const [openings, setOpenings] = useState<Opening[]>([]);
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [openId, setOpenId] = useState<number | null>(null);
    const [roleFilter, setRoleFilter] = useState("");
    const [remarks, setRemarks] = useState("");
    const [draft, setDraft] = useState<Draft | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await fetch("/api/admin/careers", { cache: "no-store" });
            if (res.status === 401) return router.replace("/login");
            if (!res.ok) throw new Error();
            const data = await res.json();
            setOpenings(data.openings);
            setApplications(data.applications);
        } catch {
            toast.error("Failed to load careers data");
        } finally {
            setLoading(false);
        }
    }, [router]);

    useEffect(() => {
        if (!getAuthFromCookie()?.isAdmin) {
            router.replace("/login");
            return;
        }
        load();
    }, [load, router]);

    /** Runs a write request, reloads on success and reports the server's error otherwise. */
    const send = async (url: string, method: string, body?: object) => {
        const res = await fetch(url, {
            method,
            headers: body ? { "Content-Type": "application/json" } : undefined,
            body: body ? JSON.stringify(body) : undefined,
        }).catch(() => null);
        if (res?.ok) {
            await load();
            return true;
        }
        const data = await res?.json().catch(() => null);
        toast.error(data?.error || "Something went wrong");
        return false;
    };

    const toggle = (application: Application) => {
        if (openId === application.id) return setOpenId(null);
        setOpenId(application.id);
        setRemarks(application.remarks ?? "");
        if (!application.isRead) send(`/api/admin/applications/${application.id}`, "PATCH", { isRead: true });
    };

    const saveDraft = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!draft) return;
        setSaving(true);
        const { id, ...body } = draft;
        const ok = await send(id ? `/api/admin/careers/${id}` : "/api/admin/careers", id ? "PUT" : "POST", body);
        setSaving(false);
        if (ok) {
            setDraft(null);
            toast.success("Opening saved");
        }
    };

    const roles = Array.from(new Set(applications.map((a) => a.role))).sort();
    const shown = roleFilter ? applications.filter((a) => a.role === roleFilter) : applications;
    const unread = applications.filter((a) => !a.isRead).length;

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4 shadow-sm">
                <Link href="/admin" className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
                    <ArrowLeft className="w-4 h-4" />
                    Dashboard
                </Link>
                <h1 className="font-bold text-slate-800">Careers</h1>
            </header>

            <main className="max-w-5xl mx-auto p-4 md:p-8">
                <div className="flex gap-2 mb-6">
                    <Button variant={tab === "applications" ? "default" : "outline"} onClick={() => setTab("applications")}>
                        Applications ({applications.length}{unread > 0 ? `, ${unread} new` : ""})
                    </Button>
                    <Button variant={tab === "openings" ? "default" : "outline"} onClick={() => setTab("openings")}>
                        Openings ({openings.length})
                    </Button>
                </div>

                {loading ? (
                    <p className="text-slate-500">Loading...</p>
                ) : tab === "applications" ? (
                    <>
                        <select
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            aria-label="Filter by position"
                            className="mb-4 h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                        >
                            <option value="">All positions</option>
                            {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                        </select>

                        {shown.length === 0 && <p className="text-slate-500">No applications yet.</p>}

                        <ul className="space-y-3">
                            {shown.map((a) => (
                                <li key={a.id} className="rounded-xl border border-slate-200 bg-white">
                                    <button
                                        onClick={() => toggle(a)}
                                        aria-expanded={openId === a.id}
                                        className="w-full flex flex-wrap items-center justify-between gap-2 px-5 py-4 text-left"
                                    >
                                        <span className="flex items-center gap-2">
                                            {!a.isRead && <span className="w-2 h-2 rounded-full bg-indigo-600" aria-label="New" />}
                                            <span className="font-bold text-slate-800">{a.name}</span>
                                            <span className="text-sm text-slate-500">{a.role}</span>
                                        </span>
                                        <span className="text-sm text-slate-500">{formatDate(a.createdAt)}</span>
                                    </button>

                                    {openId === a.id && (
                                        <div className="border-t border-slate-100 px-5 py-4 space-y-4">
                                            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
                                                <div><dt className="text-slate-500">Email</dt><dd><a href={`mailto:${a.email}`} className="text-indigo-600 break-all">{a.email}</a></dd></div>
                                                <div><dt className="text-slate-500">Mobile</dt><dd><a href={`tel:${a.mobile}`} className="text-indigo-600">{a.mobile}</a></dd></div>
                                                <div><dt className="text-slate-500">Years of experience</dt><dd>{a.yearsOfExperience === null ? "Not provided" : `${a.yearsOfExperience} ${a.yearsOfExperience === 1 ? "year" : "years"}`}</dd></div>
                                                <div><dt className="text-slate-500">Date of birth</dt><dd>{formatDate(a.dob, "UTC")}</dd></div>
                                                <div><dt className="text-slate-500">Address</dt><dd className="whitespace-pre-line break-words">{a.address}</dd></div>
                                                <div className="sm:col-span-2"><dt className="text-slate-500">Comments / questions</dt><dd className="whitespace-pre-line break-words">{a.comments || "-"}</dd></div>
                                            </dl>

                                            <a
                                                href={`/api/admin/applications/${a.id}/resume`}
                                                className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-100 break-all"
                                            >
                                                <Download className="w-4 h-4 shrink-0" />
                                                {a.resumeName}
                                            </a>

                                            <div className="space-y-2">
                                                <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Internal remarks (not shown to the applicant)" />
                                                <div className="flex justify-between gap-2">
                                                    <Button
                                                        size="sm"
                                                        onClick={async () => {
                                                            if (await send(`/api/admin/applications/${a.id}`, "PATCH", { remarks })) toast.success("Remarks saved");
                                                        }}
                                                    >
                                                        Save remarks
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="text-red-600"
                                                        onClick={() => {
                                                            if (window.confirm(`Delete the application and resume from ${a.name}? This cannot be undone.`)) {
                                                                send(`/api/admin/applications/${a.id}`, "DELETE");
                                                            }
                                                        }}
                                                    >
                                                        <Trash2 className="w-4 h-4 mr-1" />
                                                        Delete
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <div className="space-y-4">
                        {!draft && (
                            <Button onClick={() => setDraft(NEW_DRAFT)}>
                                <Plus className="w-4 h-4 mr-1" />
                                Add opening
                            </Button>
                        )}

                        {draft && (
                            <form onSubmit={saveDraft} className="rounded-xl border border-indigo-200 bg-white p-5 space-y-3">
                                <Input required maxLength={120} aria-label="Title" placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                                <Textarea required maxLength={2000} rows={4} aria-label="Description" placeholder="Description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                                <label className="flex items-center gap-2 text-sm text-slate-700">
                                    <input type="checkbox" checked={draft.isActive} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} />
                                    Show on the careers page
                                </label>
                                <label className="flex items-center gap-2 text-sm text-slate-700">
                                    <input type="checkbox" checked={draft.isFeatured} onChange={(e) => setDraft({ ...draft, isFeatured: e.target.checked })} />
                                    Show as a full-width card below the others
                                </label>
                                <div className="flex gap-2">
                                    <Button type="submit" disabled={saving}>
                                        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                                        Save
                                    </Button>
                                    <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
                                </div>
                            </form>
                        )}

                        {openings.map((o) => (
                            <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <p className="font-bold text-slate-800">
                                        {o.title}
                                        {!o.isActive && <span className="ml-2 text-xs font-semibold text-amber-600">HIDDEN</span>}
                                    </p>
                                    <p className="text-sm text-slate-600 whitespace-pre-line">{o.description}</p>
                                </div>
                                <div className="flex gap-2">
                                    <Button size="sm" variant="outline" onClick={() => send(`/api/admin/careers/${o.id}`, "PUT", { isActive: !o.isActive })}>
                                        {o.isActive ? "Hide" : "Show"}
                                    </Button>
                                    <Button size="sm" variant="outline" aria-label={`Edit ${o.title}`} onClick={() => setDraft(o)}>
                                        <Edit2 className="w-4 h-4" />
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="text-red-600"
                                        aria-label={`Delete ${o.title}`}
                                        onClick={() => {
                                            if (window.confirm(`Delete the opening "${o.title}"? Applications already received are kept.`)) {
                                                send(`/api/admin/careers/${o.id}`, "DELETE");
                                            }
                                        }}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
