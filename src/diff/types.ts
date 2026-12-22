export type Severity = 'BREAKING' | 'WARNING' | 'NON_BREAKING';

export type SpecCategory = 'FUNCTION' | 'STRUCT' | 'ENUM' | 'UNION' | 'ERROR_ENUM';

export interface DiffFinding {
  id: string;
  severity: Severity;
  category: SpecCategory;
  target: string;
  message: string;
  oldValue?: string;
  newValue?: string;
}

export interface DiffSummary {
  breaking: number;
  warnings: number;
  nonBreaking: number;
  compatible: boolean;
}

export interface DiffReport {
  oldSource: string;
  newSource: string;
  findings: DiffFinding[];
  summary: DiffSummary;
  timestamp: string;
}
