import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = "https://ansh385.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" }
  });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (request.headers.get("origin") !== allowedOrigin) return json({ error: "Origin not allowed" }, 403);

  const authorization = request.headers.get("Authorization");
  const apiUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!authorization?.startsWith("Bearer ") || !apiUrl || !publishableKey) {
    return json({ error: "Authentication required" }, 401);
  }

  const rawBody = await request.text();
  if (rawBody.length > 12000) return json({ error: "Request is too large" }, 413);

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const category = payload.category;
  const area = typeof payload.area === "string" ? payload.area.trim() : "";
  const description = typeof payload.description === "string" ? payload.description.trim() : "";
  const latitude = payload.latitude ?? null;
  const longitude = payload.longitude ?? null;
  const photoPath = typeof payload.photo_path === "string" ? payload.photo_path : null;
  const visibility = payload.visibility === "private" ? "private" : "public";
  const categories = ["Road", "Water", "Waste", "Drainage", "Streetlight", "Other"];

  if (title.length < 4 || title.length > 100) return json({ error: "Title must be 4–100 characters" }, 400);
  if (typeof category !== "string" || !categories.includes(category)) return json({ error: "Invalid category" }, 400);
  if (area.length > 120 || description.length > 1200) return json({ error: "Area or description is too long" }, 400);
  if ((latitude === null) !== (longitude === null)) return json({ error: "Provide both coordinates or neither" }, 400);
  if (latitude !== null && (typeof latitude !== "number" || typeof longitude !== "number" ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)) {
    return json({ error: "Invalid coordinates" }, 400);
  }
  if (photoPath && (photoPath.length > 300 || photoPath.startsWith("/") || photoPath.includes(".."))) {
    return json({ error: "Invalid photo path" }, 400);
  }

  const supabase = createClient(apiUrl, publishableKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) return json({ error: "Session is invalid or expired" }, 401);

  const { data, error } = await supabase.from("reports").insert({
    title, category, area, description, latitude, longitude,
    photo_path: photoPath, visibility
  }).select("id,title,category,area,description,latitude,longitude,visibility,status,created_at").single();

  if (error) return json({ error: "Could not save report", detail: error.message }, 400);
  return json({ report: data }, 201);
});
