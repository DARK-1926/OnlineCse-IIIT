import { NextResponse } from "next/server";
import { EMAIL_REGEX, PHONE_REGEX, readJsonBody, sanitizeInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const result = await readJsonBody(request);
    if ("error" in result) return result.error;
    const { body } = result;

    // Honeypot: report success so bots don't retry.
    if (body.website_hp) {
      return NextResponse.json({ success: true, message: "Inquiry received." });
    }

    const name = sanitizeInput(body.name);
    const email = sanitizeInput(body.email).toLowerCase();
    const phone = sanitizeInput(body.phone);

    if (name.length < 2) {
      return NextResponse.json({ error: "Please provide a valid full name." }, { status: 422 });
    }
    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json({ error: "Please provide a valid email address." }, { status: 422 });
    }
    if (!PHONE_REGEX.test(phone)) {
      return NextResponse.json(
        { error: "Please provide a valid phone/mobile number." },
        { status: 422 },
      );
    }
    if (body.consent !== true) {
      return NextResponse.json(
        { error: "Consent is required to process your academic inquiry." },
        { status: 422 },
      );
    }

    // TODO: persist to the admissions CRM / database. Do not log applicant PII.

    return NextResponse.json({
      success: true,
      message:
        "Your academic inquiry has been securely registered. An admissions advisor will contact you within 24 hours.",
      referenceId: `IIITDWD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    });
  } catch (err: unknown) {
    console.error("[INQUIRY_API_ERROR]", err);
    return NextResponse.json(
      { error: "An unexpected error occurred while processing your request. Please try again shortly." },
      { status: 500 },
    );
  }
}
