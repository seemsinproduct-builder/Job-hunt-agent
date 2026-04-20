import { Router, type IRouter } from "express";
import { OptimizeResumeBody } from "@workspace/api-zod";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router: IRouter = Router();

router.post("/optimize-resume", async (req, res) => {
  const parsed = OptimizeResumeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { resumeText, jobDescription, jobTitle } = parsed.data;

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `You are an expert resume coach and ATS optimization specialist. Analyze the resume against the job description and provide a detailed optimization report.

${jobTitle ? `Job Title: ${jobTitle}\n` : ""}
Job Description:
${jobDescription.slice(0, 4000)}

Resume:
${resumeText.slice(0, 3000)}

Provide a comprehensive resume optimization report. Respond with ONLY a JSON object (no markdown, no explanation):
{
  "match_score": <number 0-100>,
  "ats_breakdown": {
    "skills_match": <number 0-100>,
    "experience_match": <number 0-100>,
    "title_match": <number 0-100>
  },
  "top_3_changes": [
    "<specific actionable change 1>",
    "<specific actionable change 2>",
    "<specific actionable change 3>"
  ],
  "keywords_to_add": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "rewritten_headline": "<rewritten professional headline optimized for this role>",
  "rewritten_summary": "<rewritten 2-3 sentence professional summary tailored to this job>"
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
      match_score: number;
      ats_breakdown: { skills_match: number; experience_match: number; title_match: number };
      top_3_changes: string[];
      keywords_to_add: string[];
      rewritten_headline: string;
      rewritten_summary: string;
    };

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Error optimizing resume");
    res.status(500).json({ error: "Failed to generate optimization report" });
  }
});

export default router;
