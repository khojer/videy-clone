const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders,
  });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestGet({ request, env }) {
  try {
    const kv = env?.FOLDER_KV;
    if (!kv) {
      return jsonResponse({ error: "KV binding FOLDER_KV not configured" }, 500);
    }

    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return jsonResponse({ error: "Missing folder id" }, 400);
    }

    const raw = await kv.get(id);
    if (!raw) {
      return jsonResponse({ id, videos: [] }, 200);
    }

    return new Response(raw, { status: 200, headers: corsHeaders });
  } catch (err) {
    return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const kv = env?.FOLDER_KV;
    if (!kv) {
      return jsonResponse({ error: "KV binding FOLDER_KV not configured" }, 500);
    }

    const body = await request.json();
    const id = body?.id;
    if (!id) {
      return jsonResponse({ error: "Missing folder id" }, 400);
    }

    await kv.put(id, JSON.stringify(body));
    return jsonResponse({ success: true, id, data: body }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
  }
}
