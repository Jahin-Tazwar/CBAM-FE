import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import { AuditResult } from '../types';

const FASTAPI_URL = import.meta.env.VITE_API_URL;

export function useAudit(projectId?: string) {
  const { user, session } = useAuth();
  const [audits, setAudits] = useState<AuditResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);

  const fetchAudits = async () => {
    if (!user) return;
    setLoading(true);
    let query = supabase
      .from('audits')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (projectId) {
      query = query.eq('project_id', projectId);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching audits:', error);
    } else {
      setAudits(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAudits();
  }, [user, projectId]);

  const processFile = async (file: File, onStatusChange?: (status: AuditResult['status']) => void) => {
    if (!user || !session) throw new Error('User not authenticated');
    if (!projectId) throw new Error('Project ID is required for audit processing');
    
    setIsProcessing(true);
    setResult({
      id: 'temp-' + Date.now(),
      user_id: user.id,
      project_id: projectId,
      file_name: file.name,
      raw_file_path: '',
      created_at: new Date().toISOString(),
      status: 'uploading'
    });

    try {
      onStatusChange?.('uploading');
      
      // Check for duplicates in existing audits (Strictly block)
      const duplicateAudit = audits.find(a => a.file_name === file.name);
      if (duplicateAudit) {
        let publicUrl = duplicateAudit.raw_file_path;
        
        // If it's not already a full URL, get the public URL from storage
        if (!publicUrl.startsWith('http')) {
          const { data } = supabase.storage
            .from('cbam_uploads')
            .getPublicUrl(duplicateAudit.raw_file_path);
          publicUrl = data.publicUrl;
        }

        const errorMessage = `It looks like you've already uploaded a file named "${file.name}". To keep your audit history organized and avoid duplicate data, please rename this file and try again.`;
        
        const errorObj = new Error(errorMessage);
        (errorObj as any).duplicateUrl = publicUrl;
        
        setResult({
          id: 'error-' + Date.now(),
          user_id: user?.id || '',
          project_id: projectId,
          file_name: file.name,
          raw_file_path: '',
          created_at: new Date().toISOString(),
          status: 'error',
          error: errorMessage,
          duplicateUrl: publicUrl
        });
        
        setIsProcessing(false);
        onStatusChange?.('error');
        throw errorObj;
      }

      // Ensure session is fresh
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) throw new Error('Your session has expired. Please log out and log back in.');
      
      const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !currentSession) {
        throw new Error('Your session has expired. Please log out and log back in.');
      }

      // 1. Upload to Supabase Storage with a unique path to prevent overwriting
      const timestamp = Date.now();
      const uniqueFileName = `${timestamp}_${file.name}`;
      const filePath = `raw/${user.id}/${uniqueFileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from('cbam_uploads')
        .upload(filePath, file, { upsert: false });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('cbam_uploads')
        .getPublicUrl(filePath);

      setResult(prev => prev ? { ...prev, raw_file_path: publicUrl, status: 'analyzing' } : null);
      onStatusChange?.('analyzing');

      // Normalize URL (handle trailing slash)
      const baseUrl = FASTAPI_URL.replace(/\/$/, '');
      const targetUrl = `${baseUrl}/audit`;
      
      console.log('🚀 Initiating FastAPI Audit:', {
        url: targetUrl,
        filePath: filePath,
        tokenPrefix: currentSession.access_token.substring(0, 10) + '...'
      });

      // 2. Call FastAPI /audit
      try {
        const response = await fetch(targetUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentSession.access_token}`,
            'X-Tunnel-Skip-Anti-Phishing-Protection': 'true',
          },
          body: JSON.stringify({ 
            file_path: filePath,
            project_id: projectId // Send project_id to backend
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ FastAPI Error Response:', {
            status: response.status,
            statusText: response.statusText,
            body: errorText
          });
          
          if (response.status === 401 || errorText.toLowerCase().includes('unauthorized')) {
            throw new Error(
              'Unauthorized: Your FastAPI server or Dev Tunnel rejected the request. \n\n' +
              'CRITICAL CHECK:\n' +
              '1. Microsoft Dev Tunnel MUST be set to "Public". (Right-click port 8000 in VS Code -> Port Visibility -> Public).\n' +
              '2. If the tunnel is public, ensure your FastAPI backend is correctly validating the Supabase JWT using your Supabase JWT Secret.'
            );
          }

          let errorMessage = `FastAPI Error (${response.status})`;
          try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.detail || errorMessage;
          } catch (e) {
            errorMessage = errorText || errorMessage;
          }
          throw new Error(errorMessage);
        }

        console.log('✅ FastAPI Audit Successful');
      } catch (fetchError: any) {
        // This block catches "Failed to fetch" (Network Errors / CORS)
        console.error('🚨 Network/CORS Error detected:', fetchError);
        
        if (fetchError.name === 'TypeError' && fetchError.message === 'Failed to fetch') {
          throw new Error(
            'Connection Failed: The frontend cannot reach your FastAPI server. \n\n' +
            'Checklist:\n' +
            '1. Ensure Dev Tunnel is set to "Public" (Right-click tunnel in VS Code -> Port Visibility -> Public).\n' +
            '2. Verify FastAPI CORS middleware is added BEFORE routes.\n' +
            '3. Try adding a trailing slash to the endpoint in your FastAPI code.'
          );
        }
        throw fetchError;
      }

      // 3. Fetch the newly created/updated record from Supabase
      // (FastAPI should have inserted/updated the record in the 'audits' table)
      await fetchAudits();
      
      // Find the new audit in the list
      const { data: latestAudits } = await supabase
        .from('audits')
        .select('*')
        .eq('user_id', user.id)
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1);
      
      if (latestAudits && latestAudits[0]) {
        setResult({ ...latestAudits[0], status: 'complete' });
      } else {
        setResult(prev => prev ? { ...prev, status: 'complete' } : null);
      }

      onStatusChange?.('complete');
      setIsProcessing(false);
      return true;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred during audit processing.';
      console.error('Audit processing error:', err);
      onStatusChange?.('error');
      setResult(prev => prev ? { ...prev, status: 'error', error: errorMessage } : {
        id: 'error-' + Date.now(),
        user_id: user?.id || '',
        project_id: projectId || '',
        file_name: file.name,
        raw_file_path: '',
        created_at: new Date().toISOString(),
        status: 'error',
        error: errorMessage
      });
      setIsProcessing(false);
      throw err;
    }
  };

  const downloadReport = async (auditId: string) => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) throw new Error('User not authenticated');
    
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (!currentSession) throw new Error('User not authenticated');

    try {
      const baseUrl = FASTAPI_URL.replace(/\/$/, '');
      const targetUrl = `${baseUrl}/audit/${auditId}/pdf`;

      const response = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${currentSession.access_token}`,
          'X-Tunnel-Skip-Anti-Phishing-Protection': 'true',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to download report: ${response.statusText}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CBAM_Report_${auditId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error downloading report:', err);
      throw err;
    }
  };

  return { 
    audits, 
    loading, 
    fetchAudits, 
    processFile, 
    runAudit: processFile, // Alias for compatibility
    downloadReport,
    isProcessing, 
    result 
  };
}
