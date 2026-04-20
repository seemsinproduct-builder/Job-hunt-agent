import { Router, type IRouter } from "express";
import { ScoreAtsBody } from "@workspace/api-zod";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router: IRouter = Router();

router.post("/score-ats", async (req, res) => {
  const parsed = ScoreAtsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { resumeText, jobTitle, jobSnippet } = parsed.data;

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `You are an expert ATS (Applicant Tracking System) analyzer. Your job is to score how well a resume matches a job description.

Job Title: ${jobTitle}

Job Description Snippet:
${jobSnippet.slice(0, 3000)}

Resume Text:
${resumeText.slice(0, 3000)}

Instructions:
1. Identify the 10 most important keywords/skills from the job description
2. Count how many of these keywords/skills appear in the resume
3. Calculate a genuine ATS score from 0-100 based on keyword matches, relevant experience, and overall fit
4. Do NOT default to a middle value - give a real assessment that varies based on actual match quality
5. Identify the top missing keywords

Respond with ONLY a JSON object (no markdown, no explanation):
{
  "ats_score": <number 0-100>,
  "match_tier": "<"Strong Match" | "Good Match" | "Partial Match" | "Low Match">",
  "top_missing_keywords": ["keyword1", "keyword2", "keyword3"]
}`,
        },
      ],
    });

    const block = message.content[0];
    if (block.type !== "text") {
      res.status(500).json({ error: "Unexpected response from AI" });
      return;
    }

    let jsonStr = block.text.trim();
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonStr = jsonMatch[0];
    }

    const result = JSON.parse(jsonStr) as {
      ats_score: number;
      match_tier: string;
      top_missing_keywords: string[];
    };

    res.json({
      ats_score: Math.min(100, Math.max(0, result.ats_score)),
      match_tier: result.match_tier || "Partial Match",
      top_missing_keywords: result.top_missing_keywords || [],
    });
  } catch (err) {
    req.log.error({ err }, "Error scoring ATS");
    res.status(500).json({ error: "Failed to score resume" });
  }
});

export default router;
