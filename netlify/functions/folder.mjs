import { getStore } from "@netlify/blobs";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8",
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS,
  });
}

function isValidId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(id);
}

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const store = getStore("videy-folders");

  if (req.method === "GET") {
    const url = new URL(req.url);
    const id = (url.searchParams.get("id") || "").trim();

    if (!isValidId(id)) {
      return jsonResponse({ error: "Invalid folder id" }, 400);
    }

    const data = await store.get(id, { type: "json" });
    if (!data) {
      return jsonResponse({ error: "Folder not found" }, 404);
    }

    return jsonResponse(data, 200);
  }

  if (req.method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }

    const id = String(body?.id || "").trim();
    const title = String(body?.title || "CLONED VIDEOS").trim().slice(0, 120) || "CLONED VIDEOS";
    const videos = Array.isArray(body?.videos)
      ? body.videos.map((v) => String(v || "").trim()).filter(Boolean).slice(0, 200)
      : [];

    if (!isValidId(id)) {
      return jsonResponse({ error: "Invalid folder id" }, 400);
    }

    if (videos.length === 0) {
      return jsonResponse({ error: "Videos list cannot be empty" }, 400);
    }

    const payload = {
      id,
      title,
      videos,
      updatedAt: new Date().toISOString(),
    };

    await store.setJSON(id, payload);
    return jsonResponse({ ok: true, ...payload }, 200);
  }

  return jsonResponse({ error: "Method not allowed" }, 405);
};
