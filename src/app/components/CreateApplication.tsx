import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Save } from "lucide-react";
import { createApplication, getApplicationById, updateApplication } from "../../services/jobApplicationService";
import { ApiError } from "../../services/httpClient";
import { useLanguage } from "../../context/LanguageContext";
import { ApplicationQuality, type ApplicationStatus } from "../../types/jobApplications";

function toDateTimeInput(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const applicationQualityOptions = [
  { value: ApplicationQuality.Unrated, labelKey: "applicationQuality.unrated" },
  { value: ApplicationQuality.Strong, labelKey: "applicationQuality.strong" },
  { value: ApplicationQuality.Moderate, labelKey: "applicationQuality.moderate" },
  { value: ApplicationQuality.Stretch, labelKey: "applicationQuality.stretch" },
] as const;

export function CreateApplication() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("Draft");
  const [applicationQuality, setApplicationQuality] = useState<ApplicationQuality>(
    ApplicationQuality.Unrated
  );
  const [notes, setNotes] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [applicationUrl, setApplicationUrl] = useState("");
  const [externalJobId, setExternalJobId] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [applicationDeadline, setApplicationDeadline] = useState("");
  const [isLoadingApplication, setIsLoadingApplication] = useState(isEdit);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setIsLoadingApplication(false);
      return;
    }

    const applicationId = id;
    let active = true;
    setIsLoadingApplication(true);
    setError(null);
    setCompanyName("");
    setRoleTitle("");
    async function loadApplication() {
      try {
        const application = await getApplicationById(applicationId);
        if (!active) return;
        setCompanyName(application.companyName);
        setRoleTitle(application.roleTitle);
        setStatus(application.status);
        setApplicationQuality(application.applicationQuality);
        setNotes(application.notes ?? "");
        setDescription(application.description ?? "");
        setLocation(application.location ?? "");
        setSourceUrl(application.sourceUrl ?? "");
        setApplicationUrl(application.applicationUrl ?? "");
        setExternalJobId(application.externalJobId ?? "");
        setPublishedAt(toDateTimeInput(application.publishedAt));
        setApplicationDeadline(toDateTimeInput(application.applicationDeadline));
      } catch (loadError) {
        if (active) setError(loadError instanceof ApiError ? loadError.message : "Unable to load application.");
      } finally {
        if (active) setIsLoadingApplication(false);
      }
    }
    void loadApplication();
    return () => { active = false; };
  }, [id]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!companyName.trim() || !roleTitle.trim()) {
      setError("Company name and role title are required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const payload = {
        companyName: companyName.trim(),
        roleTitle: roleTitle.trim(),
        status,
        applicationQuality,
        notes: notes.trim() || null,
        description: description.trim() || null,
        location: location.trim() || null,
        sourceUrl: sourceUrl.trim() || null,
        applicationUrl: applicationUrl.trim() || null,
        externalJobId: externalJobId.trim() || null,
        publishedAt: publishedAt ? new Date(publishedAt).toISOString() : null,
        applicationDeadline: applicationDeadline ? new Date(applicationDeadline).toISOString() : null,
      };

      if (id) {
        await updateApplication(id, payload);
        setSuccessMessage("Application updated successfully.");
        navigate("/applications/" + id, { replace: true });
      } else {
        await createApplication(payload);
        setSuccessMessage("Application created successfully.");
        navigate("/applications", { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to save application. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <Link to="/applications" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="w-4 h-4" />
          {t("pages.createApplication.backToApplications")}
        </Link>
        <h1 className="text-[28px] font-medium mb-1">{isEdit ? "Edit Application" : t("pages.createApplication.title")}</h1>
        <p className="text-muted-foreground">{isEdit ? "Update the job details and description used for match analysis." : t("pages.createApplication.subtitle")}</p>
      </div>

      <div className="max-w-4xl space-y-6">
        {isLoadingApplication ? (
          <div className="rounded-lg border border-border bg-white p-6 text-sm text-muted-foreground">Loading application...</div>
        ) : isEdit && error && !companyName && !roleTitle ? (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="bg-white rounded-lg border border-border p-6 space-y-5">
            <h2 className="text-[17px] font-medium">Basic Information</h2>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">Company Name</label>
                <input
                  type="text"
                  placeholder="e.g., Vercel"
                  value={companyName}
                  onChange={(event) => setCompanyName(event.target.value)}
                  className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border"
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">Role Title</label>
                <input
                  type="text"
                  placeholder="e.g., Senior Frontend Engineer"
                  value={roleTitle}
                  onChange={(event) => setRoleTitle(event.target.value)}
                  className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="job-description" className="text-sm text-muted-foreground">Job Description</label>
              <textarea
                id="job-description"
                rows={10}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Paste the full job description here. Match & Prep uses this text to compare the role with your skills profile."
                className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border resize-y"
                disabled={isSubmitting}
              />
              <p className="text-xs text-muted-foreground">This is kept separate from your private application notes.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="application-location" className="text-sm text-muted-foreground">Location</label>
                <input id="application-location" type="text" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="e.g., Stockholm or Remote" className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border" disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <label htmlFor="external-job-id" className="text-sm text-muted-foreground">External Job ID</label>
                <input id="external-job-id" type="text" value={externalJobId} onChange={(event) => setExternalJobId(event.target.value)} className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border" disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <label htmlFor="source-url" className="text-sm text-muted-foreground">Job Posting URL</label>
                <input id="source-url" type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://..." className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border" disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <label htmlFor="application-url" className="text-sm text-muted-foreground">Application URL</label>
                <input id="application-url" type="url" value={applicationUrl} onChange={(event) => setApplicationUrl(event.target.value)} placeholder="https://..." className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border" disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <label htmlFor="published-at" className="text-sm text-muted-foreground">Job Published</label>
                <input id="published-at" type="datetime-local" value={publishedAt} onChange={(event) => setPublishedAt(event.target.value)} className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border" disabled={isSubmitting} />
              </div>
              <div className="space-y-2">
                <label htmlFor="application-deadline" className="text-sm text-muted-foreground">Application Deadline</label>
                <input id="application-deadline" type="datetime-local" value={applicationDeadline} onChange={(event) => setApplicationDeadline(event.target.value)} className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border" disabled={isSubmitting} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">Status</label>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value as ApplicationStatus)}
                  className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border"
                  disabled={isSubmitting}
                >
                  <option value="Draft">Draft</option>
                  <option value="Applied">Applied</option>
                  <option value="Interview">Interview</option>
                  <option value="Offer">Offer</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">
                  {t("applicationQuality.label")}
                </label>
                <select
                  value={String(applicationQuality)}
                  onChange={(event) =>
                    setApplicationQuality(Number(event.target.value) as ApplicationQuality)
                  }
                  className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border"
                  disabled={isSubmitting}
                >
                  {applicationQualityOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Notes</label>
              <textarea
                rows={4}
                placeholder="Add any notes about this application..."
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="w-full px-3 py-2 bg-[#fafafa] border border-transparent rounded-lg focus:outline-none focus:border-border resize-none"
                disabled={isSubmitting}
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm px-3 py-2">
                {error}
              </div>
            )}

            {successMessage && (
              <div className="rounded-lg border border-green-200 bg-green-50 text-green-700 text-sm px-3 py-2">
                {successMessage}
              </div>
            )}
          </div>


          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 bg-foreground text-background rounded-lg hover:bg-foreground/90 transition-colors disabled:opacity-60"
              disabled={isSubmitting}
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? "Saving..." : isEdit ? "Save Changes" : "Save Application"}
            </button>
            <Link
              to={id ? "/applications/" + id : "/applications"}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-border rounded-lg hover:bg-[#fafafa] transition-colors"
            >
              Cancel
            </Link>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
