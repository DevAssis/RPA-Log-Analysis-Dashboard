export interface KPI {
  title: string;
  value: string;
  unit: string;
  change?: string; 
}

// FIX: Add index signature to ChartDataPoint to make it compatible with the charting library,
// which expects an indexable type for its data props.
export interface ChartDataPoint {
  name: string;
  value: number;
  [key: string]: string | number;
}

export interface BarChartDataPoint {
  name: string;
  [key: string]: number | string;
}


export interface DashboardData {
  kpis: KPI[];
  processTimeDistribution: ChartDataPoint[];
  hourlyActivity: BarChartDataPoint[];
  statusSummary: ChartDataPoint[];
  errorDetails: BarChartDataPoint[];
}

export interface AnalysisResult {
  id: string;
  fileName: string;
  analysisDate: string; // ISO string
  data: DashboardData;
}