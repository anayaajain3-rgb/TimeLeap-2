import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Calls Claude for two jobs: planning the week ("plan") and splitting a project into steps ("steps").
// Only signed-in users can use it, so strangers can't run up your Anthropic bill.

const PLAN_SYSTEM = `You are TimeLeap's scheduling assistant. Build a weekly schedule.
Rules:
- Only place blocks in free time. Never overlap any "busy" item.
- Student mode: weekdays 15:00-21:00, weekends 10:00-18:00. Work mode: weekdays 09:00-17:00, no weekends.
- Work mode: leave "buffer" minutes free before and after every busy item. High priority gets morning slots.
- Student mode: give each activity its weekly hours plus extra time in proportion to gradeWeightPercent (up to 50% extra), and give higher-weight activities earlier in the week.
- Sessions are 30 to 90 minutes, spread across different days, with at least 10 minutes between blocks.
Reply with JSON only, no other text:
{"blocks":[{"title":"<activity name exactly>","day":"Mon|Tue|Wed|Thu|Fri|Sat|Sun","start":"HH:MM","minutes":60,"category":"<category>"}]}`;

const STEPS_SYSTEM = `You are TimeLeap's project planner. Break the user's project goal into 4 to 8 small, concrete steps in order.
Give each step a due date (YYYY-MM-DD) between today and the project due date, spread out sensibly.
Mark 2 or 3 key steps as milestones, always including the last step.
Step names are short actions (under 12 words). Reply with JSON only, no other text:
{"steps":[{"name":"...","date":"YYYY-MM-DD","milestone":false}]}`;

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data, error } = await createClient(url, anon).auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "AI isn't set up." }, { status: 503 });

  const body = await req.json().catch(() => ({}));
  let system: string, user: string;
  if (body.task === "plan") {
    system = PLAN_SYSTEM;
    user = JSON.stringify({
      mode: body.mode === "work" ? "work" : "student",
      buffer: Number(body.buffer) || 0,
      activities: (body.activities || []).slice(0, 20),
      busy: (body.busy || []).slice(0, 200),
    });
  } else if (body.task === "steps") {
    system = STEPS_SYSTEM;
    user = JSON.stringify({ goal: String(body.goal || "").slice(0, 300), today: body.today, due: body.due });
  } else {
    return NextResponse.json({ error: "Unknown task." }, { status: 400 });
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
      max_tokens: 4000,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!res.ok) {
    console.error("[ai] Anthropic error", res.status, await res.text());
    return NextResponse.json({ error: "AI request failed." }, { status: 502 });
  }
  const out = await res.json();
  const text: string = (out.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  try {
    return NextResponse.json(JSON.parse(text.slice(start, end + 1)));
  } catch {
    return NextResponse.json({ error: "AI reply wasn't readable." }, { status: 502 });
  }
}
