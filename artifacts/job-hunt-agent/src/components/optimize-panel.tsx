import { X, Sparkles, CheckCircle, PlusCircle, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Job, ResumeOptimization } from "@workspace/api-client-react";

interface OptimizePanelProps {
  job: Job;
  optimization: ResumeOptimization | null;
  isLoading: boolean;
  onClose: () => void;
  resumeText: string;
}

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
    </div>
  );
}

export function OptimizePanel({ job, optimization, isLoading, onClose }: OptimizePanelProps) {
  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full max-w-xl bg-card border-l border-border z-50 overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-card border-b border-border p-4 flex items-start justify-between z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Resume Optimizer</span>
            </div>
            <p className="text-xs text-muted-foreground truncate max-w-xs">{job.title} at {job.company}</p>
          </div>
          <Button
            data-testid="button-close-panel"
            variant="ghost"
            size="icon"
            className="h-8 w-8 -mt-1"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground text-sm">Analyzing your resume against this job...</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Claude AI is identifying key matches and improvements</p>
            </div>
          ) : optimization ? (
            <>
              {/* Overall Score */}
              <div className="bg-background/50 rounded-xl p-5 border border-border/50 text-center">
                <div className="text-4xl font-bold text-foreground mb-1">
                  {Math.round(optimization.match_score)}
                  <span className="text-2xl text-muted-foreground">%</span>
                </div>
                <p className="text-sm text-muted-foreground">Overall Match Score</p>
              </div>

              {/* ATS Breakdown */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">ATS Breakdown</h3>
                <div className="bg-background/30 rounded-lg p-4 border border-border/40 space-y-3">
                  <ScoreBar
                    label="Skills Match"
                    value={optimization.ats_breakdown.skills_match}
                    color="bg-blue-500"
                  />
                  <ScoreBar
                    label="Experience Match"
                    value={optimization.ats_breakdown.experience_match}
                    color="bg-purple-500"
                  />
                  <ScoreBar
                    label="Title Match"
                    value={optimization.ats_breakdown.title_match}
                    color="bg-violet-500"
                  />
                </div>
              </div>

              {/* Top 3 Changes */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Top 3 Resume Changes</h3>
                <div className="space-y-2">
                  {optimization.top_3_changes.map((change, i) => (
                    <div key={i} data-testid={`change-item-${i}`} className="flex gap-3 bg-background/30 rounded-lg p-3 border border-border/40">
                      <CheckCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-foreground">{change}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Keywords to Add */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Keywords to Add</h3>
                <div className="flex flex-wrap gap-2">
                  {optimization.keywords_to_add.map((kw, i) => (
                    <Badge
                      key={i}
                      data-testid={`keyword-${i}`}
                      variant="outline"
                      className="border-primary/30 text-primary bg-primary/5 gap-1"
                    >
                      <PlusCircle className="w-3 h-3" />
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Rewritten Headline */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Rewritten Headline</h3>
                <div className="bg-primary/5 rounded-lg p-4 border border-primary/20">
                  <p className="text-sm font-semibold text-foreground">{optimization.rewritten_headline}</p>
                </div>
              </div>

              {/* Rewritten Summary */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" />
                  Rewritten Professional Summary
                </h3>
                <div className="bg-background/30 rounded-lg p-4 border border-border/40">
                  <p className="text-sm text-foreground leading-relaxed">{optimization.rewritten_summary}</p>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
