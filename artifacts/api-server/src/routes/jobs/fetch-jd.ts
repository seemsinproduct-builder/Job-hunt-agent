import { Router, type IRouter } from "express";
import { FetchJobDescriptionBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/fetch-jd", async (req, res) => {
  const parsed = FetchJobDescriptionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { url, apifyToken } = parsed.data;

  try {
    const apifyResponse = await fetch(
      "https://api.apify.com/v2/acts/apify~website-content-crawler/run-sync-get-dataset-items?token=" + apifyToken + "&timeout=60&memory=256",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startUrls: [{ url }],
          maxCrawlPages: 1,
          maxCrawlDepth: 0,
        }),
      }
    );

    if (!apifyResponse.ok) {
      res.status(500).json({ error: `Apify request failed: ${apifyResponse.status}` });
      return;
    }

    const items = (await apifyResponse.json()) as Array<{ text?: string; markdown?: string }>;

    if (!items || items.length === 0) {
      res.status(404).json({ error: "No content found at URL" });
      return;
    }

    const content = items[0].markdown || items[0].text || "";

    res.json({ content, url });
  } catch (err) {
    req.log.error({ err }, "Error fetching job description");
    res.status(500).json({ error: "Failed to fetch job description" });
  }
});

export default router;
