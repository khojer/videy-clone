const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: CORS_HEADERS
  });
}

function isValidId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{3,64}$/.test(id);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim();

  if (!isValidId(id)) {
    return jsonResponse({ error: "Invalid folder id" }, 400);
  }
  if (!env.FOLDER_KV) {
    return jsonResponse({ error: "KV binding FOLDER_KV not configured" }, 500);
  }

  const raw = await env.FOLDER_KV.get(`folder:${id}`);
  if (!raw) {
    return jsonResponse({ error: "Folder not found" }, 404);
  }

  return new Response(raw, { status: 200, headers: CORS_HEADERS });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!env.FOLDER_KV) {
    return jsonResponse({ error: "KV binding FOLDER_KV not configured" }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const id = String(body?.id || "").trim();
  const title = String(body?.title || "CLONED VIDEOS").trim().slice(0, 120);
  const videos = Array.isArray(body?.videos)
    ? body.videos.map((v) => String(v || "").trim()).filter(Boolean).slice(0, 200)
    : [];

  if (!isValidId(id)) {
    return jsonResponse({ error: "Invalid folder id" }, 400);
  }
  if (videos.length === 0) {
    return jsonResponse({ error: "Videos list is empty" }, 400);
  }

  await env.FOLDER_KV.put(`folder:${id}`, JSON.stringify({ id, title, videos }));
  return jsonResponse({ ok: true, id, count: videos.length }, 200);
}
