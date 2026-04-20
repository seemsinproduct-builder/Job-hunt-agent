import { useState, useCallback, useRef } from "react";
import { useSearchJobs, useScoreAts, useOptimizeResume } from "@workspace/api-client-react";
import type { Job, ResumeOptimization } from "@workspace/api-client-react";
import { Upload, Search, Briefcase, X, ExternalLink, ChevronUp, ChevronDown, Filter, Sparkles, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { OptimizePanel } from "@/components/optimize-panel";
import { useToast } from "@/hooks/use-toast";

type SortKey = "title" | "company" | "location" | "atsScore" | "experienceLevel" | "datePosted";
type SortDir = "asc" | "desc";

interface EnrichedJob extends Job {
  scoringState?: "pending" | "scoring" | "done";
}

function ScoreBadge({ score }: { score: number | null | undefined }) {
  if (score === null || score === undefined) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  let cls = "score-low";
  if (score >= 72) cls = "score-high";
  else if (score >= 42) cls = "score-medium";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {score}%
    </span>
  );
}

function ExperienceBadge({ level }: { level: string | null | undefined }) {
  if (!level) return <span className="text-xs text-muted-foreground">—</span>;
  const colorMap: Record<string, string> = {
    "entry level": "bg-blue-500/10 text-blue-300 border-blue-500/20",
    "mid-senior level": "bg-purple-500/10 text-purple-300 border-purple-500/20",
    "senior level": "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",
    "director": "bg-orange-500/10 text-orange-300 border-orange-500/20",
    "internship": "bg-teal-500/10 text-teal-300 border-teal-500/20",
  };
  const cls = colorMap[level.toLowerCase()] || "bg-slate-500/10 text-slate-300 border-slate-500/20";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {level}
    </span>
  );
}

export default function HomePage() {
  const { toast } = useToast();

  // Form state
  const [apifyToken, setApifyToken] = useState(() => localStorage.getItem("apifyToken") || "");
  const [roles, setRoles] = useState("");
  const [location, setLocation] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // Jobs state
  const [jobs, setJobs] = useState<EnrichedJob[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [scoringProgress, setScoringProgress] = useState(0);

  // Filters/sort
  const [sortKey, setSortKey] = useState<SortKey>("atsScore");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [filterLevel, setFilterLevel] = useState("all");
  const [minScore, setMinScore] = useState(0);

  // Optimize panel
  const [selectedJob, setSelectedJob] = useState<EnrichedJob | null>(null);
  const [optimization, setOptimization] = useState<ResumeOptimization | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scoringRef = useRef(false);

  const searchMutation = useSearchJobs();
  const scoreAtsMutation = useScoreAts();
  const optimizeMutation = useOptimizeResume();

  const handleApifyTokenChange = (val: string) => {
    setApifyToken(val);
    localStorage.setItem("apifyToken", val);
  };

  const parsePdf = async (file: File): Promise<string> => {
    const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
    GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs`;

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await getDocument({ data: arrayBuffer }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((item: unknown) => (item as { str?: string }).str || "").join(" ") + "\n";
    }
    return text;
  };

  const handleFileUpload = async (file: File) => {
    if (file.type !== "application/pdf") {
      toast({ title: "Invalid file", description: "Please upload a PDF file", variant: "destructive" });
      return;
    }
    try {
      setProgressText("Parsing PDF...");
      const text = await parsePdf(file);
      setResumeText(text);
      setResumeFileName(file.name);
      setProgressText("");
      toast({ title: "Resume uploaded", description: `${file.name} loaded successfully` });
    } catch {
      toast({ title: "Error", description: "Failed to parse PDF", variant: "destructive" });
      setProgressText("");
    }
  };

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) await handleFileUpload(file);
  }, []);

  const handleSearch = async () => {
    if (!apifyToken.trim()) {
      toast({ title: "Missing Apify token", description: "Please enter your Apify API token", variant: "destructive" });
      return;
    }
    if (!roles.trim()) {
      toast({ title: "Missing job roles", description: "Please enter at least one job role", variant: "destructive" });
      return;
    }
    if (!location.trim()) {
      toast({ title: "Missing location", description: "Please enter a location", variant: "destructive" });
      return;
    }

    setHasSearched(true);
    setJobs([]);
    setScoringProgress(0);
    setProgressText("Scraping LinkedIn for jobs posted in the last 24 hours...");

    try {
      const result = await searchMutation.mutateAsync({
        data: { roles: roles.trim(), location: location.trim(), apifyToken: apifyToken.trim() },
      });

      const enriched: EnrichedJob[] = result.map((j) => ({ ...j, scoringState: "pending" }));
      setJobs(enriched);
      setProgressText(`Found ${enriched.length} jobs. ${resumeText ? "Scoring against your resume..." : "Upload a resume to score jobs."}`);

      if (resumeText && enriched.length > 0 && !scoringRef.current) {
        scoringRef.current = true;
        await scoreJobsBatch(enriched, resumeText);
        scoringRef.current = false;
      } else if (!resumeText) {
        setProgressText(`Found ${enriched.length} jobs. Upload a resume to score them.`);
      }
    } catch (err) {
      toast({ title: "Search failed", description: String(err), variant: "destructive" });
      setProgressText("");
    }
  };

  const scoreJobsBatch = async (jobList: EnrichedJob[], resume: string) => {
    const batchSize = 5;
    const total = jobList.length;
    let completed = 0;

    for (let i = 0; i < total; i += batchSize) {
      const batch = jobList.slice(i, i + batchSize);

      await Promise.all(
        batch.map(async (job) => {
          setJobs((prev) =>
            prev.map((j) => (j.id === job.id ? { ...j, scoringState: "scoring" } : j))
          );
          try {
            const score = await scoreAtsMutation.mutateAsync({
              data: {
                resumeText: resume,
                jobTitle: job.title,
                jobSnippet: (job.description || "").slice(0, 2000),
              },
            });
            completed++;
            setScoringProgress(Math.round((completed / total) * 100));
            setJobs((prev) =>
              prev.map((j) =>
                j.id === job.id
                  ? {
                      ...j,
                      atsScore: score.ats_score,
                      matchTier: score.match_tier,
                      topMissingKeywords: score.top_missing_keywords,
                      scoringState: "done",
                    }
                  : j
              )
            );
          } catch {
            completed++;
            setJobs((prev) =>
              prev.map((j) => (j.id === job.id ? { ...j, scoringState: "done" } : j))
            );
          }
        })
      );

      if (i + batchSize < total) {
        await new Promise((r) => setTimeout(r, 1500));
        setProgressText(`Scoring jobs... ${completed}/${total} complete`);
      }
    }

    setProgressText(`Scoring complete! All ${total} jobs analyzed.`);
    setTimeout(() => setProgressText(""), 3000);
  };

  const handleOptimize = async (job: EnrichedJob) => {
    if (!resumeText) {
      toast({ title: "No resume", description: "Upload a resume first", variant: "destructive" });
      return;
    }
    setSelectedJob(job);
    setOptimization(null);
    setPanelOpen(true);

    try {
      const result = await optimizeMutation.mutateAsync({
        data: {
          resumeText,
          jobDescription: job.description || job.title,
          jobTitle: job.title,
        },
      });
      setOptimization(result);
    } catch (err) {
      toast({ title: "Optimization failed", description: String(err), variant: "destructive" });
    }
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  };

  const sortedFiltered = [...jobs]
    .filter((j) => {
      if (filterLevel !== "all" && (j.experienceLevel || "").toLowerCase() !== filterLevel) return false;
      if (minScore > 0 && (j.atsScore ?? -1) < minScore) return false;
      return true;
    })
    .sort((a, b) => {
      let aVal: string | number = 0;
      let bVal: string | number = 0;
      if (sortKey === "atsScore") { aVal = a.atsScore ?? -1; bVal = b.atsScore ?? -1; }
      else if (sortKey === "title") { aVal = a.title; bVal = b.title; }
      else if (sortKey === "company") { aVal = a.company; bVal = b.company; }
      else if (sortKey === "location") { aVal = a.location; bVal = b.location; }
      else if (sortKey === "experienceLevel") { aVal = a.experienceLevel || ""; bVal = b.experienceLevel || ""; }
      else if (sortKey === "datePosted") { aVal = a.datePosted; bVal = b.datePosted; }

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDir === "asc" ? aVal - bVal : bVal - aVal;
      }
      return sortDir === "asc"
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ChevronUp className="w-3 h-3 opacity-30" />;
    return sortDir === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />;
  };

  const experienceLevels = [
    "all",
    "entry level",
    "mid-senior level",
    "senior level",
    "director",
    "internship",
  ];

  const isSearching = searchMutation.isPending;

  return (
    <div className="min-h-screen bg-background grid-overlay">
      {/* Header */}
      <div className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <Briefcase className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">Job Hunt Agent</h1>
              <p className="text-xs text-muted-foreground">AI-Powered LinkedIn Job Scraper</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="outline" className="text-xs border-primary/30 text-primary">
              <Sparkles className="w-3 h-3 mr-1" />
              Claude AI
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Input Form */}
        <Card className="border-border/50 purple-glow">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Apify Token */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">Apify Token</Label>
                <Input
                  data-testid="input-apify-token"
                  type="password"
                  placeholder="apify_api_..."
                  value={apifyToken}
                  onChange={(e) => handleApifyTokenChange(e.target.value)}
                  className="bg-background/50 border-border/60 focus:border-primary"
                />
              </div>

              {/* Job Roles */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">Job Roles</Label>
                <Input
                  data-testid="input-job-roles"
                  placeholder="Software Engineer, PM, Designer"
                  value={roles}
                  onChange={(e) => setRoles(e.target.value)}
                  className="bg-background/50 border-border/60 focus:border-primary"
                />
              </div>

              {/* Location */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">Location</Label>
                <Input
                  data-testid="input-location"
                  placeholder="San Francisco, CA"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="bg-background/50 border-border/60 focus:border-primary"
                />
              </div>

              {/* Search Button */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider opacity-0">Search</Label>
                <Button
                  data-testid="button-search"
                  onClick={handleSearch}
                  disabled={isSearching}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isSearching ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Searching...</>
                  ) : (
                    <><Search className="w-4 h-4 mr-2" /> Search Jobs</>
                  )}
                </Button>
              </div>
            </div>

            {/* Resume Dropzone */}
            <div className="mt-4">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">Resume (PDF)</Label>
              <div
                data-testid="dropzone-resume"
                className={`mt-1.5 border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? "border-primary bg-primary/10"
                    : resumeText
                    ? "border-green-500/40 bg-green-500/5"
                    : "border-border/60 hover:border-primary/50 bg-background/30"
                }`}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                />
                {resumeText ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
                      <Upload className="w-3 h-3 text-green-400" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm text-green-400 font-medium">{resumeFileName}</p>
                      <p className="text-xs text-muted-foreground">{resumeText.length.toLocaleString()} characters parsed • Text stays in browser</p>
                    </div>
                    <button
                      className="ml-auto text-muted-foreground hover:text-foreground"
                      onClick={(e) => { e.stopPropagation(); setResumeText(""); setResumeFileName(""); }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Drop your PDF resume here or <span className="text-primary">browse</span>
                    </p>
                    <p className="text-xs text-muted-foreground/60 mt-1">Text is parsed client-side and never leaves your browser</p>
                  </div>
                )}
              </div>
            </div>

            {/* Progress */}
            {progressText && (
              <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                {isSearching || scoringProgress > 0 && scoringProgress < 100 ? (
                  <Loader2 className="w-4 h-4 animate-spin text-primary flex-shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 text-primary flex-shrink-0" />
                )}
                <span>{progressText}</span>
                {scoringProgress > 0 && scoringProgress < 100 && (
                  <div className="ml-auto flex items-center gap-2">
                    <div className="w-24 h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${scoringProgress}%` }}
                      />
                    </div>
                    <span className="text-xs">{scoringProgress}%</span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results */}
        {hasSearched && (
          <div className="space-y-4">
            {/* Filters */}
            {jobs.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Filters:</span>
                </div>
                <Select value={filterLevel} onValueChange={setFilterLevel}>
                  <SelectTrigger data-testid="select-experience-level" className="w-44 h-8 text-xs bg-card border-border/60">
                    <SelectValue placeholder="Experience Level" />
                  </SelectTrigger>
                  <SelectContent>
                    {experienceLevels.map((l) => (
                      <SelectItem key={l} value={l} className="text-xs">
                        {l === "all" ? "All Levels" : l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Min Score:</span>
                  <div className="w-28">
                    <Slider
                      data-testid="slider-min-score"
                      value={[minScore]}
                      onValueChange={([v]) => setMinScore(v)}
                      min={0}
                      max={100}
                      step={5}
                      className="cursor-pointer"
                    />
                  </div>
                  <span className="text-xs text-muted-foreground w-8">{minScore}%</span>
                </div>

                <div className="ml-auto text-xs text-muted-foreground">
                  Showing <span className="text-foreground font-medium">{sortedFiltered.length}</span> of {jobs.length} jobs
                </div>
              </div>
            )}

            {/* Table */}
            <Card className="border-border/50 overflow-hidden">
              {jobs.length === 0 && !isSearching ? (
                <div className="p-12 text-center">
                  <AlertCircle className="w-8 h-8 mx-auto mb-3 text-muted-foreground/50" />
                  <p className="text-muted-foreground">No jobs found. Try different search terms.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50 bg-muted/30">
                        {[
                          { key: "title" as SortKey, label: "Job Title" },
                          { key: "company" as SortKey, label: "Company" },
                          { key: "location" as SortKey, label: "Location" },
                          { key: "atsScore" as SortKey, label: "ATS Score" },
                          { key: "experienceLevel" as SortKey, label: "Level" },
                          { key: "datePosted" as SortKey, label: "Posted" },
                        ].map(({ key, label }) => (
                          <th
                            key={key}
                            className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors select-none"
                            onClick={() => handleSort(key)}
                          >
                            <div className="flex items-center gap-1">
                              {label}
                              <SortIcon col={key} />
                            </div>
                          </th>
                        ))}
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {sortedFiltered.map((job) => (
                        <tr
                          key={job.id}
                          data-testid={`row-job-${job.id}`}
                          className="hover:bg-muted/20 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <div className="font-medium text-foreground truncate max-w-48">{job.title}</div>
                            {job.scoringState === "scoring" && (
                              <div className="flex items-center gap-1 mt-0.5">
                                <Loader2 className="w-3 h-3 animate-spin text-primary" />
                                <span className="text-xs text-muted-foreground">Scoring...</span>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground truncate max-w-36">{job.company}</td>
                          <td className="px-4 py-3 text-muted-foreground truncate max-w-32">{job.location}</td>
                          <td className="px-4 py-3">
                            <ScoreBadge score={job.atsScore} />
                          </td>
                          <td className="px-4 py-3">
                            <ExperienceBadge level={job.experienceLevel} />
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {job.datePosted ? new Date(job.datePosted).toLocaleDateString() : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Button
                                data-testid={`button-optimize-${job.id}`}
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                                onClick={() => handleOptimize(job)}
                                disabled={optimizeMutation.isPending && selectedJob?.id === job.id}
                              >
                                <Sparkles className="w-3 h-3 mr-1" />
                                Optimize
                              </Button>
                              <a
                                data-testid={`link-apply-${job.id}`}
                                href={job.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Apply
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )}
      </div>

      {/* Optimize Side Panel */}
      {panelOpen && selectedJob && (
        <OptimizePanel
          job={selectedJob}
          optimization={optimization}
          isLoading={optimizeMutation.isPending}
          onClose={() => { setPanelOpen(false); setSelectedJob(null); setOptimization(null); }}
          resumeText={resumeText}
        />
      )}
    </div>
  );
}
