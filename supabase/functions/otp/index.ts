// deno-lint-ignore-file no-explicit-any
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import bcrypt from "npm:bcryptjs@2.4.3";

// --- Environment helpers ---
const env = (k: string, fallback?: string) => Deno.env.get(k) ?? fallback ?? "";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const ATTO_URL = env("ATTO_URL");
const ATTO_TOKEN = env("ATTO_TOKEN");
const FROM_PHONE_NUMBER_ID = env("FROM_PHONE_NUMBER_ID");
const TEMPLATE_NAME = env("TEMPLATE_NAME", "authentication");
const TEMPLATE_LANG = env("TEMPLATE_LANG", "en_US");

const OTP_LENGTH = parseInt(env("OTP_LENGTH", "6"), 10);
const OTP_TTL_SECONDS = parseInt(env("OTP_TTL_SECONDS", "300"), 10);
const OTP_RESEND_COOLDOWN = parseInt(env("OTP_RESEND_COOLDOWN", "45"), 10);
const OTP_MAX_ATTEMPTS = parseInt(env("OTP_MAX_ATTEMPTS", "5"), 10);

const ALLOWED_ORIGINS = JSON.parse(env("ALLOWED_ORIGINS", "[]"));
const PDF_BASE_URL = env("PDF_BASE_URL");
const PDF_FILE_PATTERN = env("PDF_FILE_PATTERN", "File-{{n}}.pdf");

// --- Supabase service client ---
const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// --- Utility functions ---
function corsHeaders(origin: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function jsonResponse(status: number, body: any, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
  });
}

function normalizePhone(input: string): string {
  const digits = (input || "").replace(/\D+/g, "");
  if (digits.length === 10) return `91${digits}`; // default India
  return digits;
}

function makePdfUrl(n: number): string {
  const file = PDF_FILE_PATTERN.replace("{{n}}", String(n));
  return `${PDF_BASE_URL}${file}`;
}

async function sendWhatsAppOtp(phoneDigitsOnly: string, otp: string) {
  const payload = {
    from_phone_number_id: FROM_PHONE_NUMBER_ID,
    phone_number: phoneDigitsOnly,
    template_name: TEMPLATE_NAME,
    template_language: TEMPLATE_LANG,
    field_1: otp,
    button_0: otp,
  };

  const res = await fetch(ATTO_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ATTO_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`WhatsApp send error: HTTP ${res.status} ${txt}`);
  }
  return await res.json().catch(() => ({ ok: true }));
}

// --- OTP Request ---
async function handleRequestOtp(origin: string | null, body: any) {
  const phone = normalizePhone(body?.phone_number ?? "");
  if (!phone)
    return jsonResponse(422, { ok: false, error: "phone_number required" }, origin);

  const { data: row } = await admin
    .from("otp_codes")
    .select("*")
    .eq("phone_number", phone)
    .maybeSingle();

  const now = Date.now();
  if (row?.last_sent_at) {
    const last = new Date(row.last_sent_at).getTime();
    const diff = Math.floor((now - last) / 1000);
    if (diff < OTP_RESEND_COOLDOWN) {
      return jsonResponse(
        429,
        { ok: false, error: `Please wait ${OTP_RESEND_COOLDOWN - diff}s before resending` },
        origin
      );
    }
  }

  const otp = (Math.floor(Math.random() * Math.pow(10, OTP_LENGTH)))
    .toString()
    .padStart(OTP_LENGTH, "0");
  const otp_hash = bcrypt.hashSync(otp, bcrypt.genSaltSync(10));
  const expiresAt = new Date(now + OTP_TTL_SECONDS * 1000).toISOString();
  const nowIso = new Date(now).toISOString();

  await admin.from("otp_codes").upsert({
    phone_number: phone,
    otp_hash,
    expires_at: expiresAt,
    attempts: 0,
    last_sent_at: nowIso,
    updated_at: nowIso,
  });

  await sendWhatsAppOtp(phone, otp);

  return jsonResponse(
    200,
    {
      ok: true,
      message: "OTP sent via WhatsApp template",
      expires_in: OTP_TTL_SECONDS,
    },
    origin
  );
}

// --- Verify OTP ---
async function handleVerifyOtp(origin: string | null, body: any) {
  const phone = normalizePhone(body?.phone_number ?? "");
  const otp = String(body?.otp ?? "").trim();

  if (!phone || !otp)
    return jsonResponse(
      422,
      { ok: false, error: "phone_number and otp required" },
      origin
    );

  const { data: row } = await admin
    .from("otp_codes")
    .select("*")
    .eq("phone_number", phone)
    .maybeSingle();
  if (!row)
    return jsonResponse(400, { ok: false, error: "No OTP found for this number" }, origin);

  if ((row.attempts ?? 0) >= OTP_MAX_ATTEMPTS)
    return jsonResponse(423, { ok: false, error: "Too many failed attempts" }, origin);

  if (row.expires_at && Date.now() > new Date(row.expires_at).getTime())
    return jsonResponse(410, { ok: false, error: "OTP expired" }, origin);

  const ok = bcrypt.compareSync(otp, row.otp_hash || "");
  if (!ok) {
    await admin
      .from("otp_codes")
      .update({
        attempts: (row.attempts ?? 0) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("phone_number", phone);
    return jsonResponse(401, { ok: false, error: "Invalid OTP" }, origin);
  }

  const session_token = btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))
  );
  await admin
    .from("otp_codes")
    .update({
      is_verified: true,
      verified_at: new Date().toISOString(),
      session_token,
      updated_at: new Date().toISOString(),
    })
    .eq("phone_number", phone);

  return jsonResponse(
    200,
    {
      ok: true,
      message: "OTP verified successfully",
      session_token,
    },
    origin
  );
}

async function handleUpdateUserDetails(origin: string | null, req: Request, body: any) {
  const token = getAuthToken(req);
  if (!token) return jsonResponse(401, { ok: false, error: "Missing token" }, origin);

  const phone = await getPhoneByToken(token);
  if (!phone) return jsonResponse(401, { ok: false, error: "Invalid session" }, origin);

  const { name, business_name, turnover } = body;
  if (!name || !business_name || !turnover) {
    return jsonResponse(
      422,
      { ok: false, error: "name, business_name, and turnover are required" },
      origin
    );
  }

  const { error } = await admin
    .from("otp_codes")
    .update({
      name,
      business_name,
      turnover,
      updated_at: new Date().toISOString(),
    })
    .eq("phone_number", phone);

  if (error) throw error;

  return jsonResponse(200, { ok: true, message: "User details updated" }, origin);
}


function getAuthToken(req: Request): string | null {
  const hdr = req.headers.get("Authorization") || "";
  const m = hdr.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}

async function getPhoneByToken(token: string): Promise<string | null> {
  const { data } = await admin
    .from("otp_codes")
    .select("phone_number")
    .eq("session_token", token)
    .eq("is_verified", true)
    .maybeSingle();
  return data?.phone_number ?? null;
}

// --- Topics ---
const TOPICS = [
  "Retail Business",
  "E-Commerce Business – Scaleup Template",
  "Saas Business – Scaleup Template",
  "Professional service firm",
  "Food & Beverage business",
  "Real Estate",
  "Manufacturing",
  "Consulting",
  "Technology Startup",
  "Education & Training",
  "Event Management",
  "App Development",
  "Health & Wellness",
  "Financial Advisory",
  "Freelance Business",
  "Media & Publishing",
  "Travel Agency",
  "Subscription Box",
  "Beauty Salon & Spa",
  "Creative Agency",
  "Social Media Management",
  "Cleaning Service",
  "Sports & Fitness",
  "Non-Profit Organization",
  "Transportation Business",
].map((name, i) => ({ id: i + 1, name }));

async function handleGetTopics(origin: string | null, req: Request) {
  const token = getAuthToken(req);
  if (!token) return jsonResponse(401, { ok: false, error: "Missing token" }, origin);
  const phone = await getPhoneByToken(token);
  if (!phone) return jsonResponse(401, { ok: false, error: "Invalid session" }, origin);

  const { data: row } = await admin
    .from("otp_codes")
    .select("selected_topic, selected_topic_name, pdf_url")
    .eq("phone_number", phone)
    .maybeSingle();

  return jsonResponse(
    200,
    {
      ok: true,
      topics: TOPICS,
      alreadySelected: !!row?.selected_topic,
      selected: row?.selected_topic
        ? {
            id: row.selected_topic,
            name: row.selected_topic_name,
            url: row.pdf_url,
          }
        : null,
    },
    origin
  );
}

async function handleSelectTopic(origin: string | null, req: Request, body: any) {
  const token = getAuthToken(req);
  if (!token) return jsonResponse(401, { ok: false, error: "Missing token" }, origin);
  const phone = await getPhoneByToken(token);
  if (!phone) return jsonResponse(401, { ok: false, error: "Invalid session" }, origin);

  const topicId = Number(body?.topic_id ?? 0);
  if (!Number.isInteger(topicId) || topicId < 1 || topicId > 25)
    return jsonResponse(
      422,
      { ok: false, error: "topic_id must be between 1 and 25" },
      origin
    );

  const { data: row } = await admin
    .from("otp_codes")
    .select("selected_topic")
    .eq("phone_number", phone)
    .maybeSingle();

  if (row?.selected_topic)
    return jsonResponse(
      409,
      { ok: false, already: true, message: "You already downloaded your one topic." },
      origin
    );

  const topic = TOPICS.find((t) => t.id === topicId)!;
  const pdf_url = makePdfUrl(topicId);

  await admin
    .from("otp_codes")
    .update({
      selected_topic: topicId,
      selected_topic_name: topic.name,
      pdf_url,
      downloaded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("phone_number", phone);

  return jsonResponse(200, { ok: true, topic, url: pdf_url }, origin);
}

// --- Main server ---
serve(async (req: Request) => {
  const origin = req.headers.get("Origin");

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  const url = new URL(req.url);
  // ✅ FIXED REGEX (no escaping issues)
  const path = url.pathname.replace(/\/+$/, "");

  try {
    if (req.method === "POST" && path.endsWith("/request-otp")) {
      const body = await req.json().catch(() => ({}));
      return await handleRequestOtp(origin, body);
    }
    if (req.method === "POST" && path.endsWith("/verify-otp")) {
      const body = await req.json().catch(() => ({}));
      return await handleVerifyOtp(origin, body);
    }
    if (req.method === "GET" && path.endsWith("/topics")) {
      return await handleGetTopics(origin, req);
    }
    if (req.method === "POST" && path.endsWith("/select-topic")) {
      const body = await req.json().catch(() => ({}));
      return await handleSelectTopic(origin, req, body);
    }
    if (req.method === "POST" && path.endsWith("/update-user-details")) {
      const body = await req.json().catch(() => ({}));
      return await handleUpdateUserDetails(origin, req, body);
    }

    return jsonResponse(404, { ok: false, error: "Invalid endpoint" }, origin);
  } catch (e: any) {
    return jsonResponse(500, { ok: false, error: String(e?.message ?? e) }, origin);
  }
});
