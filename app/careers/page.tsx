"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Briefcase, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/src/components/Navbar";
import Footer from "@/src/components/Footer";
import WhatsAppButton from "@/src/components/WhatsAppButton";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/src/components/ui/dialog";
import { FieldError } from "@/src/components/FormFeedback";
import apiClient from "@/lib/api-client";
import { rules } from "@/lib/validation";
import { dobError, resumeError, RESUME_ACCEPT } from "@/lib/careers";

type Opening = { id: number; title: string; description: string; isFeatured: boolean };

type ApplicationForm = {
    name: string;
    email: string;
    dob: string;
    yearsOfExperience: number | undefined;
    address: string;
    mobile: string;
    resume: FileList | null;
    comments: string;
    website: string;
};

const EMPTY: ApplicationForm = {
    name: "", email: "", dob: "", address: "", mobile: "", yearsOfExperience: undefined, resume: null, comments: "", website: "",
};

export default function CareersPage() {
    const router = useRouter();
    const [today, setToday] = useState<string>();
    useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);
    // The role whose card was clicked. The application popup is open while this is set.
    const [selected, setSelected] = useState<Opening | null>(null);

    const { data: openings = [], isLoading, isError } = useQuery({
        queryKey: ["careers"],
        queryFn: async () => (await apiClient.get<Opening[]>("/careers")).data,
    });

    const { register, handleSubmit, formState: { errors } } = useForm<ApplicationForm>({ defaultValues: EMPTY });

    const mutation = useMutation({
        mutationFn: async (data: ApplicationForm) => {
            const body = new FormData();
            body.append("openingId", String(selected!.id));
            (["name", "email", "dob", "address", "mobile", "yearsOfExperience", "comments", "website"] as const)
                .forEach((key) => body.append(key, String(data[key])));
            body.append("resume", data.resume![0]);
            // Let the browser set the multipart boundary (apiClient defaults to JSON).
            return apiClient.post("/careers/apply", body, { headers: { "Content-Type": undefined } });
        },
        onSuccess: () => {
            toast.success("Application sent!", { description: "Our team will review it and get in touch." });
            router.push("/");
        },
        onError: (error: any) => {
            toast.error("Could not send your application", {
                description: error?.response?.data?.error || "Please check your connection and try again.",
            });
        },
    });

    const applyFor = (opening: Opening) => {
        setSelected(opening);
    };

    const fieldClass = (invalid: unknown) => `h-12 rounded-xl bg-white ${invalid ? "border-red-500/60" : "border-slate-200"}`;

    return (
        <div className="min-h-screen bg-background overflow-x-hidden">
            <Navbar />

            <main className="pt-32 md:pt-40 pb-24">
                <div className="container mx-auto px-4 text-center">
                    <h1 className="text-4xl md:text-6xl font-bold text-slate-800 mb-6">Careers at LEARNSQUARE</h1>
                    <p className="text-[#5e6282] text-lg font-medium max-w-2xl mx-auto">
                        Help colleges and students succeed. Pick a role below and send us your application.
                    </p>
                </div>

                <section className="container mx-auto px-4 mt-16 max-w-5xl" aria-labelledby="openings-heading">
                    <h2 id="openings-heading" className="text-2xl md:text-3xl font-bold text-[#1a2b4b] mb-8">Open positions</h2>

                    {isLoading && <p className="text-slate-500">Loading openings...</p>}
                    {isError && <p className="text-red-600">We could not load the openings. Please refresh the page.</p>}
                    {!isLoading && !isError && openings.length === 0 && (
                        <p className="text-slate-500">There are no open positions right now. Please check back soon.</p>
                    )}

                    <div className="grid gap-5 md:grid-cols-2">
                        {openings.map((opening) => (
                            <article key={opening.id} onClick={() => applyFor(opening)} className={`flex cursor-pointer flex-col transition-shadow hover:shadow-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ${opening.isFeatured ? "md:col-span-2" : ""}`}>
                                <div className="flex items-start gap-3 mb-3">
                                    <div className="w-10 h-10 shrink-0 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                        <Briefcase className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-900 self-center">{opening.title}</h3>
                                </div>
                                <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line flex-1">{opening.description}</p>
                                <Button type="button" className="mt-5 self-start rounded-xl">
                                    Apply now
                                </Button>
                            </article>
                        ))}
                    </div>
                </section>
            </main>

            <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
                <DialogContent className="block max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 sm:rounded-2xl md:p-8">
                    <DialogTitle className="text-2xl md:text-3xl font-bold leading-tight text-[#1a2b4b] mb-2 pr-6">Apply for {selected?.title}</DialogTitle>
                    <DialogDescription className="text-slate-500 text-sm mb-6">Fields marked * are required.</DialogDescription>

                    <form noValidate onSubmit={handleSubmit((data) => mutation.mutate(data))} className="grid gap-5 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="name">Name *</Label>
                            <Input id="name" autoComplete="name" maxLength={100} aria-invalid={!!errors.name} className={fieldClass(errors.name)} {...register("name", rules.required("Name"))} />
                            <FieldError message={errors.name?.message} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Email *</Label>
                            <Input id="email" type="email" autoComplete="email" maxLength={200} aria-invalid={!!errors.email} className={fieldClass(errors.email)} {...register("email", rules.email())} />
                            <FieldError message={errors.email?.message} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="dob">Date of birth *</Label>
                            <Input id="dob" type="date" autoComplete="bday" min="1900-01-01" max={today} aria-invalid={!!errors.dob} className={fieldClass(errors.dob)} {...register("dob", { validate: (v) => dobError(v) ?? true })} />
                            <FieldError message={errors.dob?.message} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="mobile">Mobile number *</Label>
                            <Input id="mobile" type="tel" autoComplete="tel" maxLength={20} aria-invalid={!!errors.mobile} className={fieldClass(errors.mobile)} {...register("mobile", rules.phone())} />
                            <FieldError message={errors.mobile?.message} />
                        </div>

                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="address">Address *</Label>
                            <Textarea id="address" autoComplete="street-address" rows={3} maxLength={500} aria-invalid={!!errors.address} className={`rounded-xl bg-white ${errors.address ? "border-red-500/60" : "border-slate-200"}`} {...register("address", rules.required("Address"))} />
                            <FieldError message={errors.address?.message} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="yearsOfExperience">Years of experience *</Label>
                            <Input id="yearsOfExperience" type="number" min="0" max="60" step="1" inputMode="numeric" aria-invalid={!!errors.yearsOfExperience} className={fieldClass(errors.yearsOfExperience)} {...register("yearsOfExperience", { required: "Years of experience is required", min: { value: 0, message: "Enter 0 or more years" }, max: { value: 60, message: "Enter 60 years or fewer" }, valueAsNumber: true })} />
                            <FieldError message={errors.yearsOfExperience?.message} />
                        </div>

                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="resume">Resume * <span className="font-normal text-slate-500">(PDF, DOC or DOCX, up to 5 MB)</span></Label>
                            <Input id="resume" type="file" accept={RESUME_ACCEPT} aria-invalid={!!errors.resume} className={`${fieldClass(errors.resume)} py-2.5`} {...register("resume", { validate: (files) => resumeError(files?.[0]) ?? true })} />
                            <FieldError message={errors.resume?.message} />
                        </div>

                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="comments">Comments, or ask us anything</Label>
                            <Textarea id="comments" rows={4} maxLength={2000} className="rounded-xl bg-white border-slate-200" {...register("comments")} />
                        </div>

                        {/* Honeypot: hidden from people, filled in by bots. */}
                        <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" {...register("website")} />

                        <Button type="submit" disabled={mutation.isPending || mutation.isSuccess} className="md:col-span-2 h-12 rounded-xl font-bold gap-2">
                            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            {mutation.isPending ? "Sending..." : "Submit application"}
                        </Button>
                    </form>
                </DialogContent>
            </Dialog>

            <Footer />
            <WhatsAppButton />
        </div>
    );
}
