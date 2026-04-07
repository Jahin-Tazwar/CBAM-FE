import { useState, useEffect, useCallback } from 'react';
import {
  validateProjectFull,
  getAggregation,
  getDebugEmissions,
  generateCBAMReport,
  generateQuarterlyReports as apiGenerateQuarterlyReports,
  listProjectReports,
  getReport,
  downloadReportExcel,
  type ValidationResult,
  type CBAMReportResponse,
  type CBAMReportRecord,
  type QuarterlyReport
} from '../lib/api';

interface DataSummary {
  total_records: number;
  years_found: number[];
  records_by_year: Record<string, number>;
}

interface OtherYearData {
  year: number;
  record_count: number;
  months: string[];
}

interface EnhancedValidation extends ValidationResult {
  reporting_year: number;
  data_summary: DataSummary;
  other_years_found: OtherYearData[];
}

interface ReportsCache {
  reports: CBAMReportRecord[];
  validation: EnhancedValidation | null;
  aggregated: any | null;
}

const reportsCache = new Map<string, ReportsCache>();

interface UseReportsReturn {
  reports: CBAMReportRecord[];
  loading: boolean;
  error: string | null;
  validation: EnhancedValidation | null;
  aggregated: any | null;
  debugData: any | null;
  quarterlyReports: QuarterlyReport[];
  downloadingReportId: string | null;
  fetchReports: () => Promise<void>;
  validate: () => Promise<void>;
  getDebug: () => Promise<void>;
  aggregate: () => Promise<void>;
  generateReport: (format?: 'transitional' | 'final') => Promise<CBAMReportResponse>;
  generateQuarterlyReports: () => Promise<QuarterlyReport[]>;
  downloadExcel: (reportId: string, reportData?: CBAMReportRecord) => Promise<void>;
}

export function useCBAMReports(projectId: string): UseReportsReturn {
  const cached = projectId ? reportsCache.get(projectId) : undefined;
  const [reports, setReports] = useState<CBAMReportRecord[]>(cached?.reports || []);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const [validation, setValidation] = useState<EnhancedValidation | null>(cached?.validation || null);
  const [aggregated, setAggregated] = useState<any | null>(cached?.aggregated || null);
  const [debugData, setDebugData] = useState<any | null>(null);
  const [quarterlyReports, setQuarterlyReports] = useState<QuarterlyReport[]>([]);
  const [downloadingReportId, setDownloadingReportId] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    if (!projectId) return;
    if (reportsCache.has(projectId)) {
      const cached = reportsCache.get(projectId)!;
      setReports(cached.reports);
      setValidation(cached.validation);
      setAggregated(cached.aggregated);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await listProjectReports(projectId);
      setReports(data);
      if (reportsCache.has(projectId)) {
        reportsCache.set(projectId, { ...reportsCache.get(projectId)!, reports: data });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const validate = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await validateProjectFull(projectId);
      setValidation(result);
      if (reportsCache.has(projectId)) {
        reportsCache.set(projectId, { ...reportsCache.get(projectId)!, validation: result });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to validate');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const getDebug = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await getDebugEmissions(projectId);
      setDebugData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get debug data');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const aggregate = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getAggregation(projectId);
      setAggregated(data);
      if (reportsCache.has(projectId)) {
        reportsCache.set(projectId, { ...reportsCache.get(projectId)!, aggregated: data });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to aggregate');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const generateReport = useCallback(async (format: 'transitional' | 'final' = 'transitional'): Promise<CBAMReportResponse> => {
    if (!projectId) throw new Error('No project selected');
    setLoading(true);
    setError(null);
    try {
      const result = await generateCBAMReport(projectId, format);
      reportsCache.delete(projectId);
      await fetchReports();
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate report';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [projectId, fetchReports]);

  const generateQuarterlyReports = useCallback(async (): Promise<QuarterlyReport[]> => {
    if (!projectId) throw new Error('No project selected');
    setLoading(true);
    setError(null);
    try {
      const result = await apiGenerateQuarterlyReports(projectId);
      setQuarterlyReports(result.quarters || []);
      reportsCache.delete(projectId);
      await fetchReports();
      return result.quarters || [];
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate quarterly reports';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [projectId, fetchReports]);

  const downloadExcel = useCallback(async (reportId: string, reportData?: CBAMReportRecord) => {
    try {
      setDownloadingReportId(reportId);
      const blob = await downloadReportExcel(reportId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const quarter = reportData?.json_report?.reporting_period?.quarter || '';
      const year = reportData?.json_report?.reporting_period?.year || '';
      
      let filename;
      if (quarter && year) {
        filename = `CBAM_Report_${quarter}_${year}_${reportId}.xlsx`;
      } else if (year) {
        filename = `CBAM_Report_annual_${reportId}.xlsx`;
      } else {
        filename = `CBAM_Report_${reportId}.xlsx`;
      }
      
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download');
    } finally {
      setDownloadingReportId(null);
    }
  }, []);

  useEffect(() => {
    if (projectId) {
      fetchReports();
    }
  }, [fetchReports]);

  return {
    reports,
    loading,
    error,
    validation,
    aggregated,
    debugData,
    quarterlyReports,
    downloadingReportId,
    fetchReports,
    validate,
    getDebug,
    aggregate,
    generateReport,
    generateQuarterlyReports,
    downloadExcel
  };
}
