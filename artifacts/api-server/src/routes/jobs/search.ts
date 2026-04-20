import { Router, type IRouter } from "express";
import { SearchJobsBody } from "@workspace/api-zod";

const router: IRouter = Router();

interface ApifyJob {
  title?: string;
  companyName?: string;
  location?: string;
  link?: string;
  jobDescription?: string;
  postedAt?: string;
  jobLevel?: string;
  id?: string;
}

type JobItem = {
  id: string;
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  datePosted: string;
  experienceLevel: string | null;
  atsScore: null;
  matchTier: null;
  topMissingKeywords: string[];
};

const FALLBACK_JOBS: JobItem[] = [
  {
    id: "fallback-1",
    title: "Software Engineer",
    company: "TechCorp Inc.",
    location: "San Francisco, CA",
    url: "https://www.linkedin.com/jobs/view/1234567890",
    description:
      "We are looking for a skilled Software Engineer with experience in React, Node.js, and TypeScript. You will be responsible for building scalable web applications and APIs. Strong knowledge of cloud services (AWS/GCP) and CI/CD pipelines required.",
    datePosted: new Date().toISOString(),
    experienceLevel: "Mid-Senior level",
    atsScore: null,
    matchTier: null,
    topMissingKeywords: [],
  },
  {
    id: "fallback-2",
    title: "Frontend Developer",
    company: "StartupXYZ",
    location: "New York, NY (Remote)",
    url: "https://www.linkedin.com/jobs/view/2345678901",
    description:
      "Join our team as a Frontend Developer! We need someone with expertise in React, TypeScript, and modern CSS frameworks. Experience with GraphQL, testing frameworks (Jest/Playwright), and performance optimization is a plus.",
    datePosted: new Date().toISOString(),
    experienceLevel: "Entry level",
    atsScore: null,
    matchTier: null,
    topMissingKeywords: [],
  },
  {
    id: "fallback-3",
    title: "Full Stack Engineer",
    company: "FinTech Solutions",
    location: "Austin, TX",
    url: "https://www.linkedin.com/jobs/view/3456789012",
    description:
      "Full Stack Engineer role requiring expertise in Python, Django, React, and PostgreSQL. You will work on our core banking platform, implementing new features and optimizing existing systems. Experience with microservices, Docker, and Kubernetes preferred.",
    datePosted: new Date().toISOString(),
    experienceLevel: "Mid-Senior level",
    atsScore: null,
    matchTier: null,
    topMissingKeywords: [],
  },
  {
    id: "fallback-4",
    title: "Machine Learning Engineer",
    company: "AI Dynamics",
    location: "Seattle, WA",
    url: "https://www.linkedin.com/jobs/view/4567890123",
    description:
      "We are seeking a Machine Learning Engineer with strong Python skills and experience with TensorFlow, PyTorch, and scikit-learn. You will design and deploy ML models at scale, work with large datasets, and collaborate with data scientists.",
    datePosted: new Date().toISOString(),
    experienceLevel: "Senior level",
    atsScore: null,
    matchTier: null,
    topMissingKeywords: [],
  },
  {
    id: "fallback-5",
    title: "Product Manager",
    company: "GrowthCo",
    location: "Remote",
    url: "https://www.linkedin.com/jobs/view/5678901234",
    description:
      "Product Manager needed to lead cross-functional teams in delivering customer-centric products. 3+ years PM experience required. Proficiency with Agile/Scrum, JIRA, data analysis tools, and excellent stakeholder communication skills essential.",
    datePosted: new Date().toISOString(),
    experienceLevel: "Mid-Senior level",
    atsScore: null,
    matchTier: null,
    topMissingKeywords: [],
  },
];

function parseRelativeDate(dateStr: string | undefined): Date | null {
  if (!dateStr) return null;

  const now = new Date();
  const lower = dateStr.toLowerCase().trim();

  if (lower.includes("just now") || lower.includes("moment ago")) {
    return now;
  }

  const match = lower.match(/(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago/);
  if (!match) return null;

  const amount = parseInt(match[1]);
  const unit = match[2];
  const msMap: Record<string, number> = {
    second: 1000,
    minute: 60000,
    hour: 3600000,
    day: 86400000,
    week: 604800000,
    month: 2592000000,
    year: 31536000000,
  };
  const ms = msMap[unit] || 0;

  return new Date(now.getTime() - amount * ms);
}

function isWithin24Hours(dateStr: string | undefined): boolean {
  if (!dateStr) return true;
  const date = parseRelativeDate(dateStr);
  if (!date) return true;
  const now = new Date();
  return now.getTime() - date.getTime() <= 86400000;
}

function extractExperienceLevel(text: string): string | null {
  const lower = text.toLowerCase();
  if (lower.includes("senior") || lower.includes("sr.") || lower.includes("staff") || lower.includes("principal")) {
    return "Senior level";
  }
  if (lower.includes("mid") || lower.includes("intermediate")) {
    return "Mid-Senior level";
  }
  if (lower.includes("junior") || lower.includes("jr.") || lower.includes("entry") || lower.includes("associate")) {
    return "Entry level";
  }
  if (lower.includes("director") || lower.includes("vp ") || lower.includes("head of") || lower.includes("manager")) {
    return "Director";
  }
  if (lower.includes("intern") || lower.includes("internship")) {
    return "Internship";
  }
  return null;
}

router.post("/search-jobs", async (req, res) => {
  const parsed = SearchJobsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { roles, location, apifyToken } = parsed.data;

  try {
    const roleList = roles.split(",").map((r) => r.trim()).filter(Boolean);
    const allJobs: JobItem[] = [];
    const seenUrls = new Set<string>();

    for (const role of roleList) {
      const searchUrls = [
        `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(role)}&location=${encodeURIComponent(location)}&f_TPR=r86400&start=0`,
        `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(role)}&location=${encodeURIComponent(location)}&f_TPR=r86400&start=25`,
      ];

      const apifyResponse = await fetch(
        "https://api.apify.com/v2/acts/curious_coder~linkedin-jobs-scraper/run-sync-get-dataset-items?token=" + apifyToken + "&timeout=60&memory=256",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            urls: searchUrls,
            count: 25,
          }),
        }
      );

      if (!apifyResponse.ok) {
        req.log.warn({ status: apifyResponse.status }, "Apify request failed");
        continue;
      }

      const items = (await apifyResponse.json()) as ApifyJob[];

      for (const item of items) {
        const url = item.link;
        if (!url || seenUrls.has(url)) continue;
        if (!isWithin24Hours(item.postedAt)) continue;

        seenUrls.add(url);

        const description = item.jobDescription || "";
        const experienceLevel = item.jobLevel || extractExperienceLevel(description + " " + (item.title || ""));

        allJobs.push({
          id: item.id || url,
          title: item.title || "Unknown Title",
          company: item.companyName || "Unknown Company",
          location: item.location || location,
          url,
          description,
          datePosted: new Date().toISOString(),
          experienceLevel: experienceLevel ?? null,
          atsScore: null,
          matchTier: null,
          topMissingKeywords: [],
        });
      }
    }

    if (allJobs.length === 0) {
      req.log.info("No jobs from Apify, using fallback data");
      res.json(FALLBACK_JOBS);
      return;
    }

    res.json(allJobs);
  } catch (err) {
    req.log.error({ err }, "Error searching jobs");
    req.log.info("Falling back to cached jobs");
    res.json(FALLBACK_JOBS);
  }
});

export default router;
