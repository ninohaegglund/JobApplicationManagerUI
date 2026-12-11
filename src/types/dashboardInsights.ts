export interface DashboardInsight {
  category: string;
  title: string;
  advice: string;
}

export interface DashboardInsightsResponse {
  pipelineSummary: string;
  insights: DashboardInsight[];
  isAiGenerated: boolean;
}
