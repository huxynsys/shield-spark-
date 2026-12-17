/** Marks a message read or unread. Returns an error message for the admin, or null when it worked. */
export async function setReadRequest(id: string, read: boolean, send: typeof fetch = fetch): Promise<string | null> {
  try {
    const response = await send(`/api/admin/messages/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ read }),
    });
    if (response.ok) return null;
    const body: unknown = await response.json().catch(() => null);
    const message = typeof body === "object" && body !== null && "message" in body ? (body as { message: unknown }).message : null;
    return typeof message === "string" && message ? message.slice(0, 200) : "Something went wrong. Please try again.";
  } catch {
    return "We could not reach the server. Check your connection and try again.";
  }
}
