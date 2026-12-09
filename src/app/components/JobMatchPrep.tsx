import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { LoaderCircle, Sparkles } from "lucide-react";
import { ApiError } from "../../services/httpClient";
import { analyzeApplicationMatch, getSkillProfile } from "../../services/skillProfileService";
import type { JobMatchAnalysis } from "../../types/skillProfile";

interface JobMatchPrepProps {
  applicationId: string | number;
}

function getErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Unable to analyze this application.";
}

function hasSavedProfileContent(profile: Awaited<ReturnType<typeof getSkillProfile>>): boolean {
  return Boolean(
    profile.updatedAt &&
    (profile.headline.trim() ||
      profile.targetRoles.length ||
      profile.technicalSkills.length ||
      profile.projectsAndExperience.trim()),
  );
}

export function JobMatchPrep({ applicationId }: JobMatchPrepProps) {
  const [analysis, setAnalysis] = useState<JobMatchAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [error, setError] = useState("");
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), [applicationId]);

  async function handleAnalyze() {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setIsAnalyzing(true);
    setNeedsProfile(false);
    setAnalysis(null);
    setError("");

    try {
      const profile = await getSkillProfile(controller.signal);
      if (!hasSavedProfileContent(profile)) {
        setNeedsProfile(true);
        return;
      }
      const result = await analyzeApplicationMatch(applicationId, controller.signal);
      setAnalysis(result);
    } catch (requestError) {
      if (!controller.signal.aborted) setError(getErrorMessage(requestError));
    } finally {
      if (!controller.signal.aborted) setIsAnalyzing(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-white p-5 shadow-sm md:p-6" aria-labelledby="job-match-heading">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="job-match-heading" className="text-[18px] font-semibold text-slate-900">Job Match &amp; Prep</h2>
          <p className="mt-1 text-[15px] leading-6 text-slate-600">Compare this role with your saved skills profile and prepare talking points.</p>
        </div>
        <button
          type="button"
          onClick={() => void handleAnalyze()}
          disabled={isAnalyzing}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isAnalyzing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {isAnalyzing ? "Analyzing..." : "Analyze Match & Prep"}
        </button>
      </div>

      {needsProfile && (
        <div className="max-w-[72ch] rounded-lg border border-amber-200 bg-amber-50 p-4 text-[15px] leading-6 text-amber-950">
          Save your skills profile first to get a job match and interview preparation.
          <Link to="/profile" className="ml-1 font-semibold text-amber-900 underline underline-offset-2">Go to My Profile / Skills</Link>
        </div>
      )}
      {error && <div role="alert" className="max-w-[72ch] rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[15px] leading-6 text-red-700">{error}</div>}

      {analysis && (
        <div className="max-w-[72ch] space-y-4 text-[15px] leading-6 text-slate-700">
          <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="font-semibold text-slate-900">Match summary</h3>
              <span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (analysis.isAiGenerated ? "bg-violet-100 text-violet-800" : "bg-slate-200 text-slate-700")}>
                {analysis.isAiGenerated ? "AI Advisor" : "Quick Match"}
              </span>
            </div>
            <p>{analysis.matchSummary}</p>
          </article>

          <div className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <h3 className="mb-2 font-semibold text-slate-900">Matching skills</h3>
              {analysis.matchingSkills.length ? (
                <ul className="list-inside list-disc space-y-1">
                  {analysis.matchingSkills.map((skill, index) => <li key={skill + index}>{skill}</li>)}
                </ul>
              ) : <p className="text-slate-600">No direct skill matches found yet.</p>}
            </article>
            <article className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <h3 className="mb-2 font-semibold text-slate-900">Gaps to prepare</h3>
              {analysis.missingOrGapSkills.length ? (
                <ul className="list-inside list-disc space-y-1">
                  {analysis.missingOrGapSkills.map((skill, index) => <li key={skill + index}>{skill}</li>)}
                </ul>
              ) : <p className="text-slate-600">No specific skill gaps were identified.</p>}
            </article>
          </div>

          <article className="rounded-xl border border-border bg-white p-4">
            <h3 className="mb-2 font-semibold text-slate-900">Talking points</h3>
            <ul className="list-inside list-disc space-y-1">
              {analysis.talkingPoints.map((point, index) => <li key={point + index}>{point}</li>)}
            </ul>
          </article>

          <article className="rounded-xl border border-border bg-white p-4">
            <h3 className="mb-2 font-semibold text-slate-900">Practice interview questions</h3>
            <ol className="list-inside list-decimal space-y-1">
              {analysis.interviewQuestions.map((question, index) => <li key={question + index}>{question}</li>)}
            </ol>
          </article>
        </div>
      )}
    </section>
  );
}
