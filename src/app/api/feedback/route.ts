import { NextResponse } from "next/server";

// Emails landing-page feedback to FEEDBACK_TO_EMAIL using Resend.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { rating?: string; comments?: string };
  if (body.rating !== "good" && body.rating !== "bad") {
    return NextResponse.json({ error: "Rating must be good or bad." }, { status: 400 });
  }
  const text = `Experience: ${body.rating}\n\nFeedback:\n${String(body.comments ?? "").slice(0, 5000) || "(none)"}`;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log("[feedback] RESEND_API_KEY not set. Feedback received:\n" + text);
    return NextResponse.json({ ok: true, emailed: false });
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.FEEDBACK_FROM_EMAIL || "TimeLeap <onboarding@resend.dev>",
      to: process.env.FEEDBACK_TO_EMAIL || "anayaajain3@gmail.com",
      subject: `TimeLeap feedback: ${body.rating}`,
      text,
    }),
  });
  if (!res.ok) {
    console.error("[feedback] Resend error", res.status, await res.text());
    return NextResponse.json({ error: "Email failed." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, emailed: true });
}
