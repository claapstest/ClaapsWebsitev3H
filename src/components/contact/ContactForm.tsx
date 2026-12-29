"use client";

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MailCheck,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";

interface ContactFormProps {
  solutionTitles: string[];
}

interface BookingConfirmation {
  referenceId: string;
  submittedAt: string;
  senderName: string;
  senderEmail: string;
  service: string;
  internalRecipient: string;
  deliveryMode: string;
}

export function ContactForm({ solutionTitles }: ContactFormProps) {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage("");

    const form = e.currentTarget;
    const formData = new FormData(form);

    const payload = {
      name: String(formData.get("name") || ""),
      email: String(formData.get("email") || ""),
      company: String(formData.get("company") || ""),
      service: String(formData.get("service") || ""),
      message: String(formData.get("message") || ""),
      website: String(formData.get("website") || ""), // honeypot
    };

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setErrorMessage(
          data?.error || "Please check your details and try again."
        );
        return;
      }

      setConfirmation({
        referenceId: data?.referenceId || "CLP-OK",
        submittedAt: data?.confirmation?.submittedAt || new Date().toISOString(),
        senderName: data?.confirmation?.sender?.name || payload.name,
        senderEmail: data?.confirmation?.sender?.email || payload.email,
        service: data?.confirmation?.sender?.service || payload.service || "General Inquiry / Demo",
        internalRecipient: data?.confirmation?.internalNotification?.recipient || "info@claaps.com",
        deliveryMode: data?.confirmation?.internalNotification?.deliveryMode || "local-preview",
      });
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
      setErrorMessage("Network error. Please try again in a moment.");
    }
  }

  if (status === "success" && confirmation) {
    const formattedTime = new Date(confirmation.submittedAt).toLocaleString(
      undefined,
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );

    return (
      <div className="space-y-5 rounded-card border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-xl font-bold text-brand-primary">
            Demo / Inquiry Confirmed
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">
            Thank you, <strong>{confirmation.senderName}</strong>. Your request
            has been validated and recorded with reference{" "}
            <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-bold text-brand-primary border border-emerald-200">
              {confirmation.referenceId}
            </span>
            .
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-200/80 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-brand-primary">
              <MailCheck className="h-4 w-4 text-emerald-600" />
              Sender Confirmation
            </div>
            <dl className="mt-3 space-y-1.5 text-xs text-ink-secondary">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Reply-to Email</dt>
                <dd className="truncate font-semibold text-brand-primary">
                  {confirmation.senderEmail}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Topic</dt>
                <dd className="truncate font-semibold text-brand-primary">
                  {confirmation.service}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Submitted</dt>
                <dd className="font-medium">{formattedTime}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-brand-primary">
              <ShieldCheck className="h-4 w-4 text-brand-accent" />
              CLAAPS Internal Routing
            </div>
            <dl className="mt-3 space-y-1.5 text-xs text-ink-secondary">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Recipient</dt>
                <dd className="truncate font-semibold text-brand-primary">
                  {confirmation.internalRecipient}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Delivery Mode</dt>
                <dd className="font-semibold text-brand-primary">
                  {confirmation.deliveryMode === "webhook-configured"
                    ? "Webhook Configured"
                    : "Local Preview Mode"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Reference</dt>
                <dd className="font-mono font-bold text-brand-primary">
                  {confirmation.referenceId}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <p className="text-center text-[11px] text-ink-muted">
          Note: In zero-cost local mode, no paid email API is called until{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px] text-brand-primary">
            CONTACT_WEBHOOK_URL
          </code>{" "}
          is configured in your environment.
        </p>

        <div className="text-center">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setConfirmation(null);
              setStatus("idle");
            }}
          >
            Submit another request
          </Button>
        </div>
      </div>
    );
  }

  const fieldClasses =
    "w-full rounded-control border border-line-strong bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/15";

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Honeypot field for basic bot protection */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-semibold text-brand-primary">
            Full Name <span className="text-brand-accent">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="Your name"
            className={fieldClasses}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-semibold text-brand-primary">
            Work Email <span className="text-brand-accent">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="you@company.com"
            className={fieldClasses}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="company" className="block text-sm font-semibold text-brand-primary">
            Company / Organization
          </label>
          <input
            id="company"
            name="company"
            type="text"
            placeholder="Company name"
            className={fieldClasses}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="service" className="block text-sm font-semibold text-brand-primary">
            Area of Interest
          </label>
          <select id="service" name="service" defaultValue="" className={fieldClasses}>
            <option value="">Select a solution (optional)</option>
            {solutionTitles.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
            <option value="Custom Project / Advisory">Custom Project / Advisory</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="message" className="block text-sm font-semibold text-brand-primary">
          Project Details <span className="text-brand-accent">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={5}
          placeholder="Tell us about the workflow, goal, or challenge you want to solve..."
          className={fieldClasses}
        />
      </div>

      {status === "error" && errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-control border border-brand-accent/30 bg-brand-accent-soft px-4 py-3 text-sm text-brand-accent-dark"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-muted">
          Validated securely via Zod on our server route. No third-party tracking. Do not enter API keys, passwords, or card numbers.
        </p>
        <Button type="submit" variant="accent" size="lg" disabled={status === "submitting"}>
          {status === "submitting" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              Request a Demo
              <Send className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
