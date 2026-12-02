import { NextResponse } from "next/server";
import { EMAIL_REGEX, PHONE_REGEX, readJsonBody, sanitizeInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const result = await readJsonBody(request);
    if ("error" in result) return result.error;
    const { body } = result;

    // Honeypot: report success so bots don't retry.
    if (body.website_hp) {
      return NextResponse.json({ success: true });
    }

    const name = sanitizeInput(body.name);
    const email = sanitizeInput(body.email).toLowerCase();
    const phone = sanitizeInput(body.phone);

    if (name.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 422 });
    }
    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email." }, { status: 422 });
    }
    if (!PHONE_REGEX.test(phone)) {
      return NextResponse.json({ error: "Please enter a valid mobile number." }, { status: 422 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("[BROCHURE_API_ERROR]", err);
    return NextResponse.json(
      { error: "Unable to process brochure request at this moment." },
      { status: 500 },
    );
  }
}
