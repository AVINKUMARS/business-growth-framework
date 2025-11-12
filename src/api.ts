// src/api.ts

const BASE = import.meta.env.VITE_FUNCTION_URL as string;
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export interface ApiResponse {
  ok: boolean;
  message?: string;
  error?: string;
  expires_in?: number;
  session_token?: string;
  topics?: { id: number; name: string }[];
  selected?: { id: number; name: string; url: string } | null;
  alreadySelected?: boolean;
  url?: string;
  topic?: { id: number; name: string };
}

/**
 * Request OTP to WhatsApp
 */
export async function requestOtp(phone_number: string): Promise<ApiResponse> {
  const res = await fetch(`${BASE}/request-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ANON_KEY}`, // JWT from Supabase project anon key
    },
    body: JSON.stringify({ phone_number }),
  });
  return res.json();
}

export interface UpdateUserDetailsPayload {
  name: string;
  business_name: string;
  turnover: string;
}

/**
 * Update user details after OTP verification
 */
export async function updateUserDetails(
  session_token: string,
  payload: UpdateUserDetailsPayload
): Promise<ApiResponse> {
  const res = await fetch(`${BASE}/update-user-details`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session_token}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}

/**
 * Verify OTP and get session_token
 */
export async function verifyOtp(phone_number: string, otp: string): Promise<ApiResponse> {
  const res = await fetch(`${BASE}/verify-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ANON_KEY}`,
    },
    body: JSON.stringify({ phone_number, otp }),
  });
  return res.json();
}

/**
 * Get all topics (protected by custom session_token)
 */
export async function getTopics(session_token: string): Promise<ApiResponse> {
  const res = await fetch(`${BASE}/topics`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session_token}`, // <-- custom token from verify-otp
    },
  });

  // Handle invalid responses gracefully
  if (!res.ok) {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: false, error: text };
    }
  }

  return res.json();
}

/**
 * Select one topic (protected by custom session_token)
 */
export async function selectTopic(session_token: string, topic_id: number): Promise<ApiResponse> {
  const res = await fetch(`${BASE}/select-topic`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session_token}`,
    },
    body: JSON.stringify({ topic_id }),
  });

  if (!res.ok) {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: false, error: text };
    }
  }

  return res.json();
}
