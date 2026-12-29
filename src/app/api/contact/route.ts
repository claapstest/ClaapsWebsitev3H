import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";

function sanitizeText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

const sanitizedString = (max: number) =>
  z.string().max(max).transform(sanitizeText);

const contactSchema = z.object({
  name: sanitizedString(100).refine(
    (v) => v.length >= 2,
    "Please enter your name (at least 2 characters)."
  ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(150, "Email address is too long."),
  company: sanitizedString(120).optional().default(""),
  service: sanitizedString(120).optional().default(""),
  message: sanitizedString(2000).refine(
    (v) => v.length >= 10,
    "Please share a few more details (at least 10 characters)."
  ),
  // Honeypot field — must stay empty for real submissions
  website: z.string().max(200).optional().default(""),
});

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const parsed = contactSchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || "Invalid submission data.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    // Explicitly reject spam / honeypot submissions
    if (parsed.data.website.trim().length > 0) {
      return NextResponse.json(
        { error: "Submission rejected." },
        { status: 400 }
      );
    }

    const referenceId = `CLP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const receivedAt = new Date().toISOString();

    // Safe env-based notification recipient lookup (no hardcoded secrets)
    const notificationRecipient =
      process.env.CONTACT_NOTIFICATION_EMAIL ||
      process.env.NEXT_PUBLIC_COMPANY_EMAIL ||
      "info@claaps.com";
    const deliveryMode = process.env.CONTACT_WEBHOOK_URL
      ? "webhook-configured"
      : "local-preview";

    // Never log secrets, emails, or raw message payloads.
    console.info("[contact] Demo / inquiry accepted", {
      referenceId,
      hasCompany: Boolean(parsed.data.company),
      service: parsed.data.service || "general",
      deliveryMode,
      receivedAt,
    });

    return NextResponse.json(
      {
        ok: true,
        referenceId,
        message: "Thank you for contacting CLAAPS Technology & Services.",
        confirmation: {
          submittedAt: receivedAt,
          sender: {
            name: parsed.data.name,
            email: parsed.data.email,
            service: parsed.data.service || "General Inquiry / Demo",
          },
          internalNotification: {
            recipient: notificationRecipient,
            deliveryMode,
          },
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to process request. Please ensure valid JSON." },
      { status: 400 }
    );
  }
}
