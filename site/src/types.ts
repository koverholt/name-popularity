export interface NameData {
  input_name: string;
  formatted_name_sum: string;
  top_year: number;
  female_count: number[];
  female_year: number[];
  male_count: number[];
  male_year: number[];
}

export interface ChartDataPoint {
  year: number;
  male: number;
  female: number;
}

export interface MultiNameChartDataPoint {
  year: number;
  [name: string]: number;
}

export interface NameInsights {
  name: string;
  totalCount: string;
  topYear: number;
  ageEstimate: string;
  peakDecade: string;
}
