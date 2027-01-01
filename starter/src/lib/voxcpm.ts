// Server-side only. Never import this module into a Client Component.
export async function synthesizeChisa(text: string): Promise<ArrayBuffer> {
  const base = process.env.VOXCPM_SERVICE_URL;
  const secret = process.env.VOXCPM_INTERNAL_SECRET;
  if (!base || !secret) throw new Error("VoxCPM service is not configured");

  const response = await fetch(`${base.replace(/\\/$/, "")}/v1/speech`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-internal-secret": secret,
    },
    body: JSON.stringify({ text }),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`VoxCPM request failed: ${response.status}`);
  }
  return response.arrayBuffer();
}
