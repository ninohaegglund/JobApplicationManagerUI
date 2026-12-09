import { useEffect, useRef, useState, type FormEvent } from "react";
import { FileUp, LoaderCircle, Save, Sparkles } from "lucide-react";
import { Link } from "react-router";
import { ApiError } from "../../services/httpClient";
import { getCVDocuments } from "../../services/cvDocumentsService";
import { getSkillProfile, importSkillProfileFromPdf, saveSkillProfile } from "../../services/skillProfileService";
import type { CVDocument } from "../../types/cvDocuments";
import type { SkillProfile } from "../../types/skillProfile";

const emptyProfile: SkillProfile = {
  headline: "",
  targetRoles: [],
  technicalSkills: [],
  projectsAndExperience: "",
  preferredLocations: [],
  languages: [],
  updatedAt: null,
};

function splitList(value: string): string[] {
  return value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
}

function displayList(value: string[] | null | undefined): string {
  return Array.isArray(value) ? value.join(", ") : "";
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

const inputClass = "w-full rounded-lg border border-border bg-white px-3 py-2.5 text-[15px] outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100";
const labelClass = "block text-sm font-medium text-slate-700";

export function Profile() {
  const [profile, setProfile] = useState<SkillProfile>(emptyProfile);
  const [targetRolesText, setTargetRolesText] = useState("");
  const [technicalSkillsText, setTechnicalSkillsText] = useState("");
  const [preferredLocationsText, setPreferredLocationsText] = useState("");
  const [languagesText, setLanguagesText] = useState("");
  const [cvDocuments, setCvDocuments] = useState<CVDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importSource, setImportSource] = useState<"upload" | "saved">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [draftImported, setDraftImported] = useState(false);
  const [importedValueCount, setImportedValueCount] = useState(0);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileFormRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function load() {
      try {
        const [savedProfile, documents] = await Promise.all([
          getSkillProfile(controller.signal),
          getCVDocuments(),
        ]);
        if (!active) return;
        setProfile({ ...emptyProfile, ...savedProfile });
        setTargetRolesText(displayList(savedProfile.targetRoles));
        setTechnicalSkillsText(displayList(savedProfile.technicalSkills));
        setPreferredLocationsText(displayList(savedProfile.preferredLocations));
        setLanguagesText(displayList(savedProfile.languages));
        setCvDocuments(documents);
        const firstPdf = documents.find((document) => document.format === "PDF");
        if (firstPdf) setSelectedDocumentId(String(firstPdf.id));
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError, "Unable to load your skills profile."));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  function update<K extends keyof SkillProfile>(key: K, value: SkillProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
    setSuccess("");
  }

  async function handleImport() {
    if (importSource === "upload" && !selectedFile) {
      setError("Choose a PDF file to import.");
      return;
    }
    if (importSource === "saved" && !selectedDocumentId) {
      setError("Choose one of your uploaded PDF documents.");
      return;
    }
    setIsImporting(true);
    setError("");
    setSuccess("");
    setDraftImported(false);
    setImportedValueCount(0);
    try {
      const imported = await importSkillProfileFromPdf(
        importSource === "upload"
          ? { file: selectedFile! }
          : { fileId: selectedDocumentId },
      );
      setProfile((current) => ({
        ...current,
        ...imported,
        preferredLocations: current.preferredLocations,
        updatedAt: current.updatedAt,
      }));
      setTargetRolesText(displayList(imported.targetRoles));
      setTechnicalSkillsText(displayList(imported.technicalSkills));
      setLanguagesText(displayList(imported.languages));
      const valueCount =
        Number(Boolean(imported.headline?.trim())) +
        (imported.targetRoles?.length ?? 0) +
        (imported.technicalSkills?.length ?? 0) +
        Number(Boolean(imported.projectsAndExperience?.trim())) +
        (imported.languages?.length ?? 0);
      setImportedValueCount(valueCount);
      setDraftImported(true);
      requestAnimationFrame(() => profileFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (importError) {
      setError(getErrorMessage(importError, "Unable to import this PDF."));
    } finally {
      setIsImporting(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setSuccess("");
    try {
      const saved = await saveSkillProfile({
        headline: profile.headline,
        targetRoles: splitList(targetRolesText),
        technicalSkills: splitList(technicalSkillsText),
        projectsAndExperience: profile.projectsAndExperience,
        preferredLocations: splitList(preferredLocationsText),
        languages: splitList(languagesText),
      });
      setProfile({ ...emptyProfile, ...saved });
      setTargetRolesText(displayList(saved.targetRoles));
      setTechnicalSkillsText(displayList(saved.technicalSkills));
      setPreferredLocationsText(displayList(saved.preferredLocations));
      setLanguagesText(displayList(saved.languages));
      setDraftImported(false);
      setSuccess("Profile saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save your skills profile."));
    } finally {
      setIsSaving(false);
    }
  }

  const pdfDocuments = cvDocuments.filter(
    (document) => document.format === "PDF" || document.contentType === "application/pdf",
  );
  const uploadTabClass = "rounded-lg px-3 py-2 text-sm font-medium " +
    (importSource === "upload" ? "bg-slate-900 text-white" : "border border-border text-slate-700 hover:bg-slate-50");
  const savedTabClass = "rounded-lg px-3 py-2 text-sm font-medium " +
    (importSource === "saved" ? "bg-slate-900 text-white" : "border border-border text-slate-700 hover:bg-slate-50");
  const importBannerClass = "max-w-3xl rounded-lg border px-4 py-3 text-sm " +
    (importedValueCount ? "border-sky-200 bg-sky-50 text-sky-900" : "border-amber-200 bg-amber-50 text-amber-950");

  return (
    <div className="space-y-6 p-6 md:p-8">
      <header className="max-w-3xl">
        <p className="mb-2 text-sm font-medium uppercase tracking-wide text-slate-500">Candidate profile</p>
        <h1 className="mb-2 text-[28px] font-semibold tracking-tight text-slate-900">My Profile / Skills</h1>
        <p className="text-[15px] leading-6 text-slate-600">
          Keep your experience and skills in one place to prepare for roles that fit your goals.
        </p>
      </header>

      {error && <div role="alert" className="max-w-3xl rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div role="status" className="max-w-3xl rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}
      {draftImported && (
        <div role="status" className={importBannerClass}>
          {importedValueCount
            ? "Draft imported with " + importedValueCount + " profile detail(s). Review the fields below and save to keep changes."
            : "The PDF import returned no profile details, so the form was not changed. Try a text-based PDF or enter your details below."}
        </div>
      )}

      <section className="max-w-3xl rounded-xl border border-border bg-white p-5 shadow-sm md:p-6" aria-labelledby="import-cv-heading">
        <div className="mb-4 flex items-start gap-3">
          <div className="rounded-lg bg-slate-100 p-2 text-slate-700"><Sparkles className="h-5 w-5" /></div>
          <div>
            <h2 id="import-cv-heading" className="text-lg font-semibold text-slate-900">Import from CV (PDF)</h2>
            <p className="mt-1 text-sm leading-5 text-slate-600">Text is extracted locally and returned as a draft for you to review.</p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="PDF source">
          <button type="button" onClick={() => setImportSource("upload")} className={uploadTabClass}>Upload a PDF</button>
          <button type="button" onClick={() => setImportSource("saved")} className={savedTabClass}>Choose uploaded PDF</button>
        </div>

        {importSource === "upload" ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="block w-full max-w-md text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-800 hover:file:bg-slate-200"
              onChange={(event) => {
                setSelectedFile(event.target.files?.[0] ?? null);
                setError("");
              }}
            />
            {selectedFile && <span className="text-sm text-slate-500">{selectedFile.name}</span>}
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select className={inputClass + " max-w-md"} value={selectedDocumentId} onChange={(event) => setSelectedDocumentId(event.target.value)} disabled={pdfDocuments.length === 0}>
              <option value="">{pdfDocuments.length ? "Select an uploaded PDF" : "No uploaded PDFs available"}</option>
              {pdfDocuments.map((document) => <option key={document.id} value={String(document.id)}>{document.name}</option>)}
            </select>
            {pdfDocuments.length === 0 && <Link to="/cv-documents" className="text-sm font-medium text-blue-700 hover:underline">Upload a CV document</Link>}
          </div>
        )}
        <button type="button" onClick={() => void handleImport()} disabled={isImporting || isLoading} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60">
          {isImporting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
          {isImporting ? "Importing draft..." : "Import skills"}
        </button>
      </section>

      {isLoading ? (
        <div className="max-w-3xl rounded-xl border border-border bg-white p-6 text-sm text-slate-500">Loading your profile...</div>
      ) : (
        <form ref={profileFormRef} onSubmit={(event) => void handleSave(event)} className="max-w-3xl space-y-5 rounded-xl border border-border bg-white p-5 shadow-sm md:p-6">
          <div>
            <label htmlFor="headline" className={labelClass}>Professional headline</label>
            <input id="headline" maxLength={300} className={inputClass + " mt-2"} value={profile.headline} onChange={(event) => update("headline", event.target.value)} placeholder="Junior .NET Developer" />
          </div>
          <div>
            <label htmlFor="target-roles" className={labelClass}>Target roles</label>
            <input id="target-roles" maxLength={2000} className={inputClass + " mt-2"} value={targetRolesText} onChange={(event) => { setTargetRolesText(event.target.value); setSuccess(""); }} placeholder="Junior .NET Developer, Full-Stack Developer" />
            <p className="mt-1 text-xs text-slate-500">Separate roles with commas.</p>
          </div>
          <div>
            <label htmlFor="technical-skills" className={labelClass}>Technical skills</label>
            <input id="technical-skills" maxLength={5000} className={inputClass + " mt-2"} value={technicalSkillsText} onChange={(event) => { setTechnicalSkillsText(event.target.value); setSuccess(""); }} placeholder="C#, ASP.NET Core, React, SQL" />
            <p className="mt-1 text-xs text-slate-500">Separate skills with commas.</p>
          </div>
          <div>
            <label htmlFor="projects-experience" className={labelClass}>Projects &amp; experience</label>
            <textarea id="projects-experience" maxLength={12000} rows={6} className={inputClass + " mt-2 resize-y"} value={profile.projectsAndExperience} onChange={(event) => update("projectsAndExperience", event.target.value)} placeholder="Summarize key projects, internships, work, your role, and outcomes." />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="preferred-locations" className={labelClass}>Preferred locations</label>
              <input id="preferred-locations" maxLength={2000} className={inputClass + " mt-2"} value={preferredLocationsText} onChange={(event) => { setPreferredLocationsText(event.target.value); setSuccess(""); }} placeholder="Stockholm, Remote" />
            </div>
            <div>
              <label htmlFor="languages" className={labelClass}>Languages</label>
              <input id="languages" maxLength={1000} className={inputClass + " mt-2"} value={languagesText} onChange={(event) => { setLanguagesText(event.target.value); setSuccess(""); }} placeholder="Swedish, English" />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">
              {profile.updatedAt ? "Last saved " + new Date(profile.updatedAt).toLocaleDateString() : "No saved skills profile yet"}
            </span>
            <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60">
              {isSaving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isSaving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
