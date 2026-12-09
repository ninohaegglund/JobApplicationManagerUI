export type ApplicationStatus = "Draft" | "Applied" | "Interview" | "Offer" | "Rejected";

export enum ApplicationQuality {
  Unrated = 0,
  Strong = 1,
  Moderate = 2,
  Stretch = 3,
}

export interface CreateJobApplicationRequest {
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  applicationQuality: ApplicationQuality;
  notes: string | null;
  externalJobId?: string | null;
  sourceUrl?: string | null;
  applicationUrl?: string | null;
  description?: string | null;
  location?: string | null;
  publishedAt?: string | null;
  applicationDeadline?: string | null;
}

export interface UpdateApplicationStatusRequest {
  status: ApplicationStatus;
  applicationQuality?: ApplicationQuality;
}

export interface UpdateApplicationNotesRequest {
  notes: string | null;
}

export interface JobApplication {
  id: string | number;
  companyName: string;
  roleTitle: string;
  status: ApplicationStatus;
  applicationQuality: ApplicationQuality;
  notes: string | null;
  externalJobId?: string | null;
  sourceUrl?: string | null;
  applicationUrl?: string | null;
  description?: string | null;
  location?: string | null;
  publishedAt?: string | null;
  applicationDeadline?: string | null;
  createdAt: string;
  updatedAt: string;
}
