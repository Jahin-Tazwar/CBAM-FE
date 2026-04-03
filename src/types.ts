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
  production_route: string;
  
  // Reporting Period
  reporting_year: number;
}

export interface AuditResult {
  id: string;
  user_id: string;
  project_id: string; // Added project_id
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
