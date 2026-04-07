import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface EmissionsData {
  scope1_tco2e: number;
  scope2_tco2e: number;
  total_tco2e: number;
  by_fuel_type: Record<string, number>;
}

export interface MonthlyEmission {
  month: string;
  scope1: number;
  scope2: number;
  total: number;
}

export interface MethodologyData {
  method_type: string;
  summary: string[];
  sections: Array<{ title: string; content: string }>;
}

export interface ValidationData {
  completeness: number;
  missing_months: string[];
  quality: 'high' | 'medium' | 'low';
  warnings: string[];
  errors: string[];
  reporting_year?: number;
  data_summary?: {
    total_records: number;
    years_found: string[];
  };
  other_years_found?: Array<{
    year: string;
    record_count: number;
    months: string[];
  }>;
  confidence_avg?: number;
  consistency_score?: number;
  completeness_warnings?: string[];
  confidence_warnings?: string[];
  consistency_warnings?: string[];
}

interface CacheData {
  emissions: EmissionsData | null;
  validation: ValidationData | null;
  lastFetched: number | null;
}

export function useProjectData(projectId?: string) {
  const [emissionsData, setEmissionsData] = useState<EmissionsData | null>(null);
  const [validationData, setValidationData] = useState<ValidationData | null>(null);
  const [monthlyEmissions, setMonthlyEmissions] = useState<MonthlyEmission[]>([]);
  const [methodology, setMethodology] = useState<MethodologyData | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  const cacheRef = useRef<CacheData>({
    emissions: null,
    validation: null,
    lastFetched: null
  });
  
  const isCacheValid = useCallback(() => {
    if (!cacheRef.current.lastFetched) return false;
    const now = Date.now();
    const cacheAge = now - cacheRef.current.lastFetched;
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
    return cacheAge < CACHE_TTL;
  }, []);

  const fetchAllData = useCallback(async (force = false) => {
    if (!projectId) return;
    
    // Check cache first unless force refresh
    if (!force && isCacheValid() && cacheRef.current.emissions && cacheRef.current.validation) {
      setEmissionsData(cacheRef.current.emissions);
      setValidationData(cacheRef.current.validation);
      setLastUpdated(cacheRef.current.lastFetched ? new Date(cacheRef.current.lastFetched) : null);
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Fetch emissions data
      const emissionsResponse = await fetch(`${API_BASE_URL}/debug-emissions/${projectId}`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      
      // Fetch validation data
      const validationResponse = await fetch(`${API_BASE_URL}/validation/${projectId}`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });

      let emissions: EmissionsData | null = null;
      let validation: ValidationData | null = null;
      let monthlyEmissionsData: MonthlyEmission[] = [];
      let methodologyData: MethodologyData | null = null;

      if (emissionsResponse.ok) {
        const emissionsJson = await emissionsResponse.json();
        emissions = emissionsJson.emissions;
        monthlyEmissionsData = emissionsJson.monthly_emissions || [];
        methodologyData = emissionsJson.methodology || null;
      }

      if (validationResponse.ok) {
        const validationJson = await validationResponse.json();
        validation = validationJson.validation;
      }

      // Update cache
      cacheRef.current = {
        emissions,
        validation,
        lastFetched: Date.now()
      };

      setEmissionsData(emissions);
      setValidationData(validation);
      setMonthlyEmissions(monthlyEmissionsData);
      setMethodology(methodologyData);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to fetch project data:', err);
    } finally {
      setLoading(false);
    }
  }, [projectId, isCacheValid]);

  const refresh = useCallback(() => {
    fetchAllData(true);
  }, [fetchAllData]);

  const invalidateCache = useCallback(() => {
    cacheRef.current = {
      emissions: null,
      validation: null,
      lastFetched: null
    };
  }, []);

  // Auto-fetch on mount or projectId change
  useEffect(() => {
    if (projectId) {
      fetchAllData();
    }
  }, [projectId, fetchAllData]);

  return {
    emissionsData,
    validationData,
    monthlyEmissions,
    methodology,
    loading,
    lastUpdated,
    refresh,
    invalidateCache,
    refetch: fetchAllData
  };
}
