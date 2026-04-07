import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import { EnergyDataRecord, FileSummary, UploadBillsResponse } from '../lib/api';
import { toggleEnergyRecord, toggleFileRecords, listProjectFiles, uploadBills as apiUploadBills } from '../lib/api';

const API_BASE_URL = import.meta.env.VITE_API_URL;

const dataCache = new Map<string, { records: EnergyDataRecord[]; files: FileSummary[] }>();

export function useEnergyData(projectId?: string) {
  const { user, session } = useAuth();
  const cachedData = projectId ? dataCache.get(projectId) : undefined;
  const [energyRecords, setEnergyRecords] = useState<EnergyDataRecord[]>(cachedData?.records || []);
  const [loading, setLoading] = useState(!cachedData);
  const [isProcessing, setIsProcessing] = useState(false);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [result, setResult] = useState<{ status: string; message?: string; energy_data_id?: string; duplicates_found?: any[]; warnings?: string[] } | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<FileSummary[]>(cachedData?.files || []);

  const fetchEnergyData = useCallback(async (silent = false) => {
    if (!user || !projectId) return;

    if (dataCache.has(projectId)) {
      const cached = dataCache.get(projectId)!;
      setEnergyRecords(cached.records);
      setUploadedFiles(cached.files);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const baseUrl = API_BASE_URL.replace(/\/$/, '');
      const targetUrl = `${baseUrl}/energy/${projectId}`;
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (!currentSession) throw new Error('Not authenticated');

      const response = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${currentSession.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch energy data');
      }

      const data = await response.json();
      const records = data.records || [];
      setEnergyRecords(records);

      const filesData = await listProjectFiles(projectId);
      const files = filesData.files || [];
      setUploadedFiles(files);

      dataCache.set(projectId, { records, files });
    } catch (error) {
      console.error('Error fetching energy data:', error);
    }
    setLoading(false);
  }, [user, projectId]);

  const fetchFiles = useCallback(async () => {
    if (!user || !projectId) return;
    try {
      const data = await listProjectFiles(projectId);
      setUploadedFiles(data.files || []);
    } catch (error) {
      console.error('Error fetching files:', error);
    }
  }, [user, projectId]);

  useEffect(() => {
    fetchEnergyData();
  }, [fetchEnergyData]);

  const uploadBill = async (file: File) => {
    if (!user || !session || !projectId) throw new Error('User or project not authenticated');
    
    setIsProcessing(true);
    setResult({ status: 'uploading' });

    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error('Your session has expired. Please log out and log back in.');
      
      const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !currentSession) {
        throw new Error('Your session has expired. Please log out and log back in.');
      }

      const timestamp = Date.now();
      const uniqueFileName = `${timestamp}_${file.name}`;
      const filePath = `raw/${user.id}/${uniqueFileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from('cbam_uploads')
        .upload(filePath, file, { upsert: false });

      if (uploadError) throw uploadError;

      setResult({ status: 'processing' });

      const baseUrl = API_BASE_URL.replace(/\/$/, '');
      const targetUrl = `${baseUrl}/upload-bill`;
      
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentSession.access_token}`,
        },
        body: JSON.stringify({ 
          file_path: filePath,
          project_id: projectId
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Failed to process bill' }));
        throw new Error(errorData.detail || 'Failed to process bill');
      }

      const data = await response.json();
      
      setResult({
        status: 'success',
        message: data.message,
        energy_data_id: data.records?.[0]?.energy_data_id,
        duplicates_found: data.errors,
        warnings: data.warnings
      });

      await fetchEnergyData(true);
      
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process bill';
      setResult({ status: 'error', message: errorMessage });
      throw err;
    } finally {
      setIsProcessing(false);
    }
  };

  const uploadBills = async (files: File[]): Promise<UploadBillsResponse> => {
    if (!user || !session || !projectId) throw new Error('User or project not authenticated');
    if (files.length === 0) throw new Error('No files to upload');

    setIsProcessing(true);
    setResult({ status: 'uploading' });

    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error('Your session has expired. Please log out and log back in.');
      
      const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !currentSession) {
        throw new Error('Your session has expired. Please log out and log back in.');
      }

      // Upload all files to storage first
      const filePaths: string[] = [];
      for (const file of files) {
        const timestamp = Date.now();
        const uniqueFileName = `${timestamp}_${file.name}`;
        const filePath = `raw/${user.id}/${uniqueFileName}`;
        
        const { error: uploadError } = await supabase.storage
          .from('cbam_uploads')
          .upload(filePath, file, { upsert: false });

        if (uploadError) throw uploadError;
        filePaths.push(filePath);
      }

      setResult({ status: 'processing' });

      // Call batch endpoint
      const baseUrl = API_BASE_URL.replace(/\/$/, '');
      const targetUrl = `${baseUrl}/upload-bills`;
      
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentSession.access_token}`,
        },
        body: JSON.stringify({ 
          file_paths: filePaths,
          project_id: projectId
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Failed to process bills' }));
        throw new Error(errorData.detail || 'Failed to process bills');
      }

      const data = await response.json();
      
      setResult({
        status: data.status,
        message: data.message,
        energy_data_id: data.results?.[0]?.records?.[0]?.energy_data_id,
        duplicates_found: [],
        warnings: data.results?.filter((r: any) => r.warnings).flatMap((r: any) => r.warnings)
      });

      // Clear cache and fetch fresh data
      dataCache.delete(projectId!);
      await fetchEnergyData(false);
      
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process bills';
      setResult({ status: 'error', message: errorMessage });
      throw err;
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleRecord = async (recordId: string) => {
    setToggleLoading(true);
    const prevRecords = [...energyRecords];
    const newRecords = prevRecords.map(r => 
      r.id === recordId ? { ...r, is_active: !r.is_active } : r
    );
    setEnergyRecords(newRecords);

    if (projectId && dataCache.has(projectId)) {
      const cached = dataCache.get(projectId)!;
      dataCache.set(projectId, { ...cached, records: newRecords });
    }
    
    try {
      await toggleEnergyRecord(recordId);
    } catch (error) {
      setEnergyRecords(prevRecords);
      if (projectId && dataCache.has(projectId)) {
        const cached = dataCache.get(projectId)!;
        dataCache.set(projectId, { ...cached, records: prevRecords });
      }
      console.error('Error toggling record:', error);
      throw error;
    } finally {
      setToggleLoading(false);
    }
  };

  const toggleFileRecordsAction = async (sourceFile: string) => {
    if (!projectId) return;
    setToggleLoading(true);
    const prevRecords = [...energyRecords];
    const prevFiles = [...uploadedFiles];
    
    const fileData = uploadedFiles.find(f => f.source_file === sourceFile);
    const willDisable = fileData?.active_count !== 0;
    
    const newRecords = prevRecords.map(r => 
      r.source_file === sourceFile ? { ...r, is_active: !willDisable } : r
    );
    const newFiles = prevFiles.map(f => 
      f.source_file === sourceFile 
        ? { ...f, active_count: willDisable ? 0 : f.record_count }
        : f
    );
    
    setEnergyRecords(newRecords);
    setUploadedFiles(newFiles);

    if (dataCache.has(projectId)) {
      dataCache.set(projectId, { records: newRecords, files: newFiles });
    }
    
    try {
      await toggleFileRecords(projectId, sourceFile);
    } catch (error) {
      setEnergyRecords(prevRecords);
      setUploadedFiles(prevFiles);
      if (dataCache.has(projectId)) {
        dataCache.set(projectId, { records: prevRecords, files: prevFiles });
      }
      console.error('Error toggling file records:', error);
      throw error;
    } finally {
      setToggleLoading(false);
    }
  };

  return { 
    energyRecords, 
    loading, 
    fetchEnergyData, 
    uploadBill,
    uploadBills,
    isProcessing, 
    toggleLoading,
    result,
    setResult,
    uploadedFiles,
    fetchFiles,
    toggleRecord,
    toggleFileRecords: toggleFileRecordsAction
  };
}