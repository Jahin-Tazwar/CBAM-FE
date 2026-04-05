export interface Project {
  id: string;
  user_id: string;
  created_at: string;
  
  // Factory / Installation Info
  factory_name: string;
  factory_address: string;
  factory_country: string;
  installation_name?: string;
  
  // Product Info
  product_name: string;
  cn_code: string;
  production_volume: number;
  production_unit?: string;
  production_route: string;
  
  // Importer Info (EU)
  importer_name: string;
  importer_country: string;
  importer_eori_number?: string;
  
  // Reporting Period
  reporting_year: number;
  
  // Status
  status?: 'active' | 'archived' | 'submitted';
}

export interface AuditResult {
  id: string;
  user_id: string;
  project_id: string;
  created_at: string;
  file_name: string;
  
  // Storage Paths
  raw_file_path: string;
  audited_file_url?: string;
  
  // Document Entities
  issuer_name?: string;
  installation_name?: string;
  id_number?: string;
  
  // Timeline
  start_date?: string;
  end_date?: string;
  statement_date?: string;
  
  // The Metric
  metric_label?: string;
  metric_value?: number;
  metric_unit?: string;
  emissions_tco2e?: number;
  
  // Regulatory Intelligence
  cn_code?: string;
  legal_reference?: string;
  factor_justification?: string;
  
  // AI & Spatial Metadata
  spatial_reasoning?: string;
  bounding_box?: number[];
  audit_notes?: string;
  json_data?: any;

  // Frontend status
  status?: 'uploading' | 'analyzing' | 'complete' | 'error';
  error?: string;
  duplicateUrl?: string;
}

export interface EnergyData {
  id: string;
  project_id: string;
  energy_type: 'electricity' | 'natural_gas' | 'diesel' | 'coal' | 'lpg' | 'steam' | 'fuel_oil' | 'biomass';
  metric_value: number;
  metric_unit: string;
  period_month: string;
  emissions_tco2e?: number;
  confidence_score?: number;
  is_validated?: boolean;
}

export interface CBAMReport {
  report_id: string;
  report_version: string;
  generated_at: string;
  reporting_format: 'transitional' | 'final';
  reporting_period: {
    start: string;
    end: string;
    year: number;
  };
  installation_details: {
    name: string;
    country: string;
    importer_name?: string;
    importer_country?: string;
    importer_eori_number?: string;
  };
  product_details: {
    name: string;
    cn_code: string;
    production_volume: number;
    production_unit: string;
    production_route?: string;
  };
  embedded_emissions: {
    total_tco2e: number;
    scope1_tco2e: number;
    scope2_tco2e: number;
    emissions_per_tonne: number;
    cbam_risk_level?: 'Low' | 'Medium' | 'High';
  };
  data_quality: {
    score: number;
    classification: 'high' | 'medium' | 'low';
  };
  verification_status: {
    status: 'draft' | 'verified' | 'submitted' | 'accepted' | 'rejected';
  };
  allocation?: {
    method: string;
    production_volume: number;
    production_unit: string;
    description: string;
  };
}

export interface ValidationResult {
  completeness: number;
  missing_months: string[];
  quality: 'high' | 'medium' | 'low';
  warnings: string[];
  errors: string[];
}

export interface GenerateReportResponse {
  status: string;
  report_id: string;
  project_id: string;
  validation: ValidationResult;
  emissions: {
    scope1_tco2e: number;
    scope2_tco2e: number;
    total_tco2e: number;
  };
  allocation: {
    emissions_per_tonne: number;
  };
  json_report: CBAMReport;
  excel_url?: string;
  db_record_id: string;
}

export interface CBAMReportRecord {
  id: string;
  project_id: string;
  reporting_format: 'transitional' | 'final';
  reporting_period_start: string;
  reporting_period_end: string;
  production_volume: number;
  production_unit: string;
  product_name: string;
  cn_code: string;
  total_electricity_mwh: number;
  total_natural_gas_mwh: number;
  total_diesel_liters: number;
  total_coal_tons: number;
  total_lpg_kg: number;
  total_steam_gj: number;
  emissions_scope1: number;
  emissions_scope2: number;
  emissions_total: number;
  emissions_per_tonne: number;
  data_quality: 'high' | 'medium' | 'low';
  completeness_score: number;
  missing_months: string[];
  validation_warnings: string[];
  status: 'draft' | 'verified' | 'submitted' | 'accepted' | 'rejected';
  excel_file_path?: string;
  json_report?: CBAMReport;
  created_at: string;
  submitted_at?: string;
}
