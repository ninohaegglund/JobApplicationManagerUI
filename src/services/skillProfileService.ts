/// <reference types="vite/client" />

import { apiRequest } from "./httpClient";
import type { JobMatchAnalysis, SkillProfile } from "../types/skillProfile";

const API_BASE_URL =
  import.meta.env.VITE_JOB_APPLICATION_API_BASE_URL ?? "https://localhost:7269";

const PROFILE_URL = "/api/profile/skills";

export function getSkillProfile(signal?: AbortSignal): Promise<SkillProfile> {
  return apiRequest<SkillProfile>(API_BASE_URL, PROFILE_URL, {
    method: "GET",
    requiresAuth: true,
    signal,
  });
}

export function saveSkillProfile(profile: Omit<SkillProfile, "updatedAt">): Promise<SkillProfile> {
  return apiRequest<SkillProfile>(API_BASE_URL, PROFILE_URL, {
    method: "PUT",
    body: profile,
    requiresAuth: true,
  });
}

export function importSkillProfileFromPdf(
  input: { file: File } | { fileId: string | number },
  signal?: AbortSignal,
): Promise<SkillProfile> {
  const body = new FormData();
  if ("file" in input) {
    body.append("file", input.file);
  } else {
    body.append("fileId", String(input.fileId));
  }

  return apiRequest<SkillProfile>(API_BASE_URL, PROFILE_URL + "/import-pdf", {
    method: "POST",
    body,
    requiresAuth: true,
    signal,
  });
}

export function analyzeApplicationMatch(
  applicationId: string | number,
  signal?: AbortSignal,
): Promise<JobMatchAnalysis> {
  return apiRequest<JobMatchAnalysis>(
    API_BASE_URL,
    "/api/applications/" + encodeURIComponent(String(applicationId)) + "/analyze",
    {
      method: "POST",
      requiresAuth: true,
      signal,
    },
  );
}
