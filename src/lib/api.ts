import { supabase } from './supabase';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface ValidationResult {
  completeness: number;
  missing_months: string[];
  quality: 'high' | 'medium' | 'low';
  warnings: string[];
  errors: string[];
}

interface EmissionsResult {
  scope1_tco2e: number;
  scope2_tco2e: number;
  total_tco2e: number;
  by_fuel_type: Record<string, number>;
}

interface AllocationResult {
  emissions_per_tonne: number;
  production_volume: number;
}

interface CBAMReportResponse {
  status: string;
  report_id: string;
  project_id: string;
  validation: ValidationResult;
  emissions: EmissionsResult;
  allocation: AllocationResult;
  json_report: any;
  excel_url?: string;
  db_record_id: string;
}

interface CBAMReportRecord {
  id: string;
  project_id: string;
  reporting_format: 'transitional' | 'final';
  reporting_period_start: string;
  reporting_period_end: string;
  production_volume: number;
  production_unit: string;
  product_name: string;
  cn_code: string;
  emissions_total: number;
  emissions_per_tonne: number;
  emissions_scope1: number;
  emissions_scope2: number;
  data_quality: 'high' | 'medium' | 'low';
  completeness_score: number;
  status: 'draft' | 'verified' | 'submitted' | 'accepted' | 'rejected';
  created_at: string;
  excel_file_path?: string;
  json_report?: any;
  quarter?: string;
}

interface EnergyDataRecord {
  id: string;
  project_id: string;
  energy_type: string;
  metric_value: number;
  metric_unit: string;
  period_month: string;
  period_start: string;
  period_end: string;
  source_file: string;
  source_file_url?: string;
  confidence_score: number;
  is_validated: boolean;
  is_active: boolean;
  created_at: string;
  source_label?: string;
  extraction_confidence?: number;
  extraction_method?: string;
  cleaning_status?: string;
}

interface FileSummary {
  source_file: string;
  source_file_url?: string;
  record_count: number;
  active_count: number;
  energy_types: string[];
  periods: string[];
}

interface CleaningMetadata {
  extraction_method: string;
  cleaning_status: string;
  records_before_cleaning: number;
  records_after_cleaning: number;
  duplicate_count: number;
}

interface UploadBillResponse {
  status: string;
  message: string;
  records_saved: number;
  records: Array<{
    energy_data_id: string;
    energy_type: string;
    metric_value: number;
    metric_unit: string;
    period_month: string;
    source_label?: string;
    confidence?: number;
  }>;
  warnings?: string[];
  errors?: string[];
  source_file: string;
  cleaning_metadata?: CleaningMetadata;
}

interface UploadBillsResponse {
  status: string;
  message: string;
  total_files: number;
  successful_files: number;
  failed_files: number;
  total_records_saved: number;
  results: Array<{
    status: string;
    file_path: string;
    records_saved: number;
    records: Array<{
      energy_data_id: string;
      energy_type: string;
      metric_value: number;
      metric_unit: string;
      period_month: string;
      source_label?: string;
      confidence?: number;
    }>;
    source_file?: string;
    annotated_url?: string;
    error?: string;
  }>;
}

interface QuarterlyReport {
  quarter: string;
  period_start: string;
  period_end: string;
  report_id: string;
  emissions: EmissionsResult;
  excel_url: string;
}

export async function getAuthHeaders(): Promise<HeadersInit> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  
  if (!token) {
    throw new Error('Not authenticated');
  }
  
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

export async function uploadBill(filePath: string, projectId: string): Promise<UploadBillResponse> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/upload-bill`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      file_path: filePath,
      project_id: projectId
    })
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to upload bill' }));
    throw new Error(error.detail || 'Failed to upload bill');
  }
  
  return response.json();
}

export async function uploadBills(filePaths: string[], projectId: string): Promise<UploadBillsResponse> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/upload-bills`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      file_paths: filePaths,
      project_id: projectId
    })
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to upload bills' }));
    throw new Error(error.detail || 'Failed to upload bills');
  }
  
  return response.json();
}

export async function getEnergyData(projectId: string): Promise<{ records: EnergyDataRecord[]; count: number }> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/energy/${projectId}`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to get energy data');
  }
  
  const data = await response.json();
  return {
    records: data.records || [],
    count: data.count || 0
  };
}

export async function validateProject(projectId: string): Promise<ValidationResult> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/validation/${projectId}`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to validate project');
  }
  
  const data = await response.json();
  return data.validation;
}

export async function getAggregation(projectId: string): Promise<any> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/aggregation/${projectId}`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to get aggregation');
  }
  
  const data = await response.json();
  return data.aggregated;
}

export async function getDebugEmissions(projectId: string): Promise<any> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/debug-emissions/${projectId}`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to get debug emissions');
  }
  
  return response.json();
}

interface ValidationResponse {
  status: string;
  project_id: string;
  validation: ValidationResult & {
    reporting_year: number;
    data_summary: {
      total_records: number;
      years_found: number[];
      records_by_year: Record<string, number>;
    };
    other_years_found: Array<{
      year: number;
      record_count: number;
      months: string[];
    }>;
  };
}

export async function validateProjectFull(projectId: string): Promise<ValidationResponse['validation']> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/validation/${projectId}`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to validate project');
  }
  
  const data = await response.json();
  return data.validation;
}

export async function generateCBAMReport(
  projectId: string,
  reportingFormat: 'transitional' | 'final' = 'transitional'
): Promise<CBAMReportResponse> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/generate-report`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      project_id: projectId,
      reporting_format: reportingFormat
    })
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to generate report' }));
    throw new Error(error.detail || 'Failed to generate report');
  }
  
  return response.json();
}

export async function generateQuarterlyReports(projectId: string): Promise<{
  status: string;
  project_id: string;
  reporting_year: number;
  quarters: QuarterlyReport[];
}> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/generate-quarterly-reports/${projectId}`, {
    method: 'POST',
    headers
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to generate quarterly reports' }));
    throw new Error(error.detail || 'Failed to generate quarterly reports');
  }
  
  return response.json();
}

export async function listProjectReports(projectId: string): Promise<CBAMReportRecord[]> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/reports/${projectId}`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to list reports');
  }
  
  const data = await response.json();
  return data.reports || [];
}

export async function getReport(reportId: string): Promise<CBAMReportRecord> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/report/${reportId}`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to get report');
  }
  
  const data = await response.json();
  return data.report;
}

export async function downloadReportExcel(reportId: string): Promise<Blob> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/report/${reportId}/excel`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to download Excel');
  }
  
  return response.blob();
}

export async function downloadExcelFile(url: string, filename: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  if (!response.ok) {
    throw new Error('Failed to download file');
  }
  
  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(downloadUrl);
}

export async function toggleEnergyRecord(recordId: string): Promise<{ status: string; is_active: boolean }> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/energy/${recordId}/toggle`, {
    method: 'PATCH',
    headers
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to toggle record' }));
    throw new Error(error.detail || 'Failed to toggle record');
  }
  
  return response.json();
}

export async function toggleFileRecords(projectId: string, sourceFile: string): Promise<{ status: string; is_active: boolean; records_affected: number }> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/energy/project/${projectId}/file/${encodeURIComponent(sourceFile)}/toggle`, {
    method: 'PATCH',
    headers
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to toggle file records' }));
    throw new Error(error.detail || 'Failed to toggle file records');
  }
  
  return response.json();
}

export async function listProjectFiles(projectId: string): Promise<{ files: FileSummary[] }> {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}/files/${projectId}`, {
    method: 'GET',
    headers
  });
  
  if (!response.ok) {
    throw new Error('Failed to list project files');
  }
  
  return response.json();
}

export { API_BASE_URL };
export type { 
  ValidationResult, 
  EmissionsResult, 
  AllocationResult, 
  CBAMReportResponse, 
  CBAMReportRecord,
  EnergyDataRecord,
  FileSummary,
  UploadBillsResponse,
  QuarterlyReport
};