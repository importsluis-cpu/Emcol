module.exports = (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.SUPABASE_PUBLISHABLE_KEY || "").trim();

  if (!url || !key) {
    return res.status(503).json({ error: "Supabase public configuration is not set." });
  }

  res.setHeader("Cache-Control", "no-store, max-age=0");
  return res.status(200).json({ url, key });
};
