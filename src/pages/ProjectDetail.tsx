import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Package, 
  Plus, 
  ShieldCheck, 
  Clock, 
  Download,
  Loader2,
  AlertCircle,
  FileText,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Zap,
  TrendingUp,
  MapPin,
  Building2,
  Calendar,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Settings,
  Layout,
  Activity,
  Flame,
  Gauge,
  Target,
  BarChart3,
  ExternalLink,
  Info,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDropzone } from 'react-dropzone';
import { useProjects } from '../hooks/useProjects';
import { useEnergyData } from '../hooks/useEnergyData';
import { useCBAMReports } from '../hooks/useCBAMReports';
import { useProjectData } from '../hooks/useProjectData';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { CBAMReportRecord } from '../lib/api';
import { PieChart, Pie, Cell, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ProjectSettings } from './ProjectSettings';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, loading: projectsLoading } = useProjects();
  const { energyRecords, loading: energyLoading, uploadBill, uploadBills, isProcessing: uploadProcessing, toggleLoading, result, setResult, uploadedFiles, toggleRecord, toggleFileRecords: toggleFileRecordsAction } = useEnergyData(id);
  const { reports, loading: reportsLoading, validation: validationFromHook, validate, generateReport, downloadExcel, generateQuarterlyReports, downloadingReportId } = useCBAMReports(id || '');
  
  // Shared project data hook (emissions + validation with caching)
  const { emissionsData, validationData, monthlyEmissions, methodology, loading: projectDataLoading, lastUpdated, refresh: refreshProjectData, invalidateCache } = useProjectData(id);
  
  const [queue, setQueue] = useState<FileQueueItem[]>([]);
  
  // Invalidate cache when new data is uploaded
  useEffect(() => {
    if (result?.status === 'success' || result?.status === 'partial_success' || (result?.energy_data_id && !result?.duplicates_found)) {
      invalidateCache();
    }
  }, [result, invalidateCache]);
  
  // Force refresh emissions after all uploads complete
  useEffect(() => {
    const allDone = queue.length > 0 && queue.every(item => item.status === 'complete' || item.status === 'error');
    if (allDone) {
      refreshProjectData();
    }
  }, [queue, refreshProjectData]);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [generateSuccess, setGenerateSuccess] = useState(false);
  const [showReports, setShowReports] = useState(false);
  const [showFileManagement, setShowFileManagement] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState<{ file: string; count: number } | null>(null);
  const [confirmToggleRecord, setConfirmToggleRecord] = useState<{ record: any } | null>(null);
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'date' | 'value' | 'type'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [activeTab, setActiveTab] = useState<'overview' | 'energy' | 'reports' | 'settings'>('overview');
  const [showCompletenessWarnings, setShowCompletenessWarnings] = useState(false);
  const [showConfidenceWarnings, setShowConfidenceWarnings] = useState(false);
  const [showConsistencyWarnings, setShowConsistencyWarnings] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [selectedFile, setSelectedFile] = useState<any | null>(null);
  const [selectedReport, setSelectedReport] = useState<CBAMReportRecord | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [reportExplanation, setReportExplanation] = useState<any>(null);
  const [showExplainModal, setShowExplainModal] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [reportInsights, setReportInsights] = useState<any>(null);
  const [showInsightsModal, setShowInsightsModal] = useState(false);
  const [chartScope, setChartScope] = useState<'scope1' | 'scope2' | 'total'>('total');
  
  // Collapsible sections state for AI Insights
  const [insightsSections, setInsightsSections] = useState({
    anomalies: true,
    context: true,
    risks: true
  });
  
  // Collapsible sections state for Explain Report
  const [explainSections, setExplainSections] = useState({
    emissionStructure: true,
    keyContributors: true,
    emissionTypes: true,
    dataQuality: true
  });

  const energyTypeColors: Record<string, string> = {
    electricity: 'bg-yellow-100 text-yellow-700',
    natural_gas: 'bg-orange-100 text-orange-700',
    diesel: 'bg-red-100 text-red-700',
    coal: 'bg-gray-100 text-gray-700',
    lpg: 'bg-purple-100 text-purple-700',
    steam: 'bg-blue-100 text-blue-700',
    fuel_oil: 'bg-amber-100 text-amber-700'
  };

  const project = projects.find(p => p.id === id);

  useEffect(() => {
    if (activeTab === 'reports' && id) {
      validate();
    }
  }, [activeTab, id]);

  const onDrop = useCallback(async (acceptedFiles: File[], fileRejections: any[]) => {
    if (!id) return;

    const newItems = acceptedFiles.map(file => ({
      file,
      status: 'uploading' as const,
      progress: 0
    }));

    const rejectionItems = fileRejections.map(rejection => ({
      file: rejection.file,
      status: 'error' as const,
      progress: 0,
      error: `File rejected: ${rejection.errors[0]?.message || 'Unsupported type'}. Please use PDF, PNG, JPG, CSV, or Excel.`
    }));
    
    setQueue(prev => [...newItems, ...rejectionItems, ...prev]);

    // Use batch upload for parallel processing
    try {
      // Mark all as processing
      setQueue(current => current.map(q => 
        acceptedFiles.includes(q.file) ? { ...q, status: 'processing', progress: 30 } : q
      ));
      
      // Upload all files in batch (parallel processing on backend)
      const batchResult = await uploadBills(acceptedFiles);
      
      // Update queue with results
      setQueue(current => current.map(q => {
        if (!acceptedFiles.includes(q.file)) return q;
        
        const result = batchResult.results?.find((r: any) => r.file_path?.includes(q.file.name));
        
        if (result?.status === 'success') {
          return { ...q, status: 'complete', progress: 100 };
        } else {
          return { 
            ...q, 
            status: 'error', 
            progress: 0,
            error: result?.error || 'Upload failed'
          };
        }
      }));
    } catch (err) {
      // Mark all as error if batch upload fails
      setQueue(current => current.map(q => 
        acceptedFiles.includes(q.file) ? { 
          ...q, 
          status: 'error', 
          error: err instanceof Error ? err.message : 'Batch upload failed'
        } : q
      ));
    }
  }, [id, uploadBills]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxSize: 10 * 1024 * 1024
  } as any);

  if (projectsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-emerald-600" size={40} />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-gray-900">Project not found</h2>
        <button onClick={() => navigate('/dashboard')} className="mt-4 text-emerald-600 hover:underline cursor-pointer">Return to Dashboard</button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <button 
            onClick={() => navigate('/dashboard')}
              className="p-3 hover:bg-gray-100 rounded-2xl transition-colors text-gray-400 hover:text-gray-900 cursor-pointer"
          >
            <ArrowLeft size={24} />
          </button>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight">{project?.factory_name}</h1>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-widest">
                {project?.reporting_year}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-gray-500 mb-3">
              <MapPin size={14} />
              <span className="text-sm">{project?.factory_address}, {project?.factory_country}</span>
            </div>
            {/* Product Details - With Labels and Color */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-medium">Product:</span>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded font-semibold">{project?.product_name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-medium">CN Code:</span>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold">{project?.cn_code}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-medium">Production:</span>
                <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded font-semibold">{project?.production_volume?.toLocaleString()}t</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400 font-medium">Importer:</span>
                <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded font-semibold">{project?.importer_name || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 bg-gray-100 rounded-2xl p-1.5 max-w-2xl">
        {([
          { key: 'overview', label: 'Overview', icon: Layout },
          { key: 'energy', label: 'Energy Data', icon: Zap },
          { key: 'reports', label: 'Reports', icon: FileText },
          { key: 'settings', label: 'Settings', icon: Settings },
        ] as const).map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all flex-1 justify-center cursor-pointer",
              activeTab === tab.key
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            )}
          >
            <tab.icon size={16} />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* CBAM Summary Dashboard - Only show on overview tab */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Year Warning + Refresh Button */}
          <div className="flex items-center justify-between gap-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3 flex-1">
              <AlertTriangle size={18} className="text-amber-600 shrink-0" />
              <p className="text-sm text-amber-800">
                Showing data for <span className="font-bold">{project?.reporting_year}</span> only. Data from other years will not be included.
              </p>
            </div>
            <button
              onClick={() => refreshProjectData()}
              disabled={projectDataLoading}
              className="p-3 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
              title={lastUpdated ? `Last updated: ${lastUpdated.toLocaleTimeString()}` : 'Refresh data'}
            >
              <RefreshCw size={18} className={cn("text-gray-600", projectDataLoading && "animate-spin")} />
            </button>
          </div>

          {/* KPI Cards Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Total Emissions - Main Highlight */}
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-white shadow-xl">
              <div className="flex items-center gap-2 mb-2">
                <Flame size={20} className="text-emerald-400" />
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Emissions</span>
              </div>
              {projectDataLoading ? (
                <div className="h-10 bg-gray-700 rounded animate-pulse" />
              ) : emissionsData ? (
                <p className="text-3xl font-black">{emissionsData.total_tco2e.toLocaleString()}</p>
              ) : (
                <p className="text-3xl font-black">-</p>
              )}
              <p className="text-xs text-gray-400 mt-1">tCO₂e</p>
            </div>

            {/* Scope 1 Emissions */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Flame size={18} className="text-orange-500" />
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Scope 1</span>
              </div>
              {projectDataLoading ? (
                <div className="h-10 bg-gray-100 rounded animate-pulse" />
              ) : emissionsData ? (
                <p className="text-2xl font-black text-gray-900">{emissionsData.scope1_tco2e.toLocaleString()}</p>
              ) : (
                <p className="text-2xl font-black text-gray-900">-</p>
              )}
              <p className="text-xs text-gray-400 mt-1">Direct (fuel)</p>
            </div>

            {/* Scope 2 Emissions */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Zap size={18} className="text-blue-500" />
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Scope 2</span>
              </div>
              {projectDataLoading ? (
                <div className="h-10 bg-gray-100 rounded animate-pulse" />
              ) : emissionsData ? (
                <p className="text-2xl font-black text-gray-900">{emissionsData.scope2_tco2e.toLocaleString()}</p>
              ) : (
                <p className="text-2xl font-black text-gray-900">-</p>
              )}
              <p className="text-xs text-gray-400 mt-1">Electricity</p>
            </div>

            {/* Emissions per Tonne */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Target size={18} className="text-purple-500" />
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Per Tonne</span>
              </div>
              {projectDataLoading ? (
                <div className="h-10 bg-gray-100 rounded animate-pulse" />
              ) : emissionsData && project?.production_volume ? (
                <p className="text-2xl font-black text-gray-900">{(emissionsData.total_tco2e / project.production_volume).toFixed(2)}</p>
              ) : (
                <p className="text-2xl font-black text-gray-900">-</p>
              )}
              <p className="text-xs text-gray-400 mt-1">tCO₂e/tonne</p>
            </div>

            {/* Data Completeness */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Gauge size={18} className="text-emerald-500" />
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Completeness</span>
              </div>
              {validationData ? (
                <>
                  <p className="text-2xl font-black text-gray-900">{(validationData.completeness * 100).toFixed(0)}%</p>
                  <p className="text-xs text-gray-400 mt-1">{12 - validationData.missing_months.length}/12 months</p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-black text-gray-900">-</p>
                  <p className="text-xs text-gray-400 mt-1">No data</p>
                </>
              )}
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Emissions by Source - Pie Chart */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 size={20} className="text-emerald-600" />
                Emissions by Source
              </h3>
              {projectDataLoading ? (
                <div className="h-[250px] flex items-center justify-center">
                  <div className="w-[180px] h-[180px] rounded-full bg-gray-100 animate-pulse" />
                </div>
              ) : emissionsData ? (
                (() => {
                  const fuelData = ['electricity', 'natural_gas', 'coal', 'diesel', 'lpg', 'steam', 'fuel_oil']
                    .map(name => ({
                      name: name.replace(/_/g, ' '),
                      value: Number(emissionsData.by_fuel_type?.[name] ?? 0)
                    }))
                    .filter(item => item.value > 0);
                  
                  if (fuelData.length === 0) {
                    return (
                      <div className="h-[250px] flex items-center justify-center text-gray-400">
                        No emissions data available
                      </div>
                    );
                  }
                  
                  return (
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={fuelData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={2}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {fuelData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={['#10B981', '#3B82F6', '#6B7280', '#EF4444', '#8B5CF6', '#EC4899', '#F59E0B'][index % 7]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => `${value.toLocaleString()} tCO₂e`} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  );
                })()
              ) : (
                <div className="h-[250px] flex items-center justify-center text-gray-400">
                  No emissions data available
                </div>
              )}
            </div>

            {/* Monthly Emissions Trend Chart */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp size={20} className="text-emerald-600" />
                Monthly Emissions Trend
              </h3>
              
              {/* Toggle Buttons */}
              <div className="flex gap-2 mb-4">
                {(['scope1', 'scope2', 'total'] as const).map(scope => (
                  <button
                    key={scope}
                    onClick={() => setChartScope(scope)}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer",
                      chartScope === scope
                        ? scope === 'scope1' ? "bg-orange-100 text-orange-700"
                          : scope === 'scope2' ? "bg-blue-100 text-blue-700"
                          : "bg-emerald-100 text-emerald-700"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    )}
                  >
                    {scope === 'scope1' ? 'Scope 1' : scope === 'scope2' ? 'Scope 2' : 'Total'}
                  </button>
                ))}
                </div>
                
                {projectDataLoading ? (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <div className="h-9 w-20 bg-gray-100 rounded-lg animate-pulse" />
                      <div className="h-9 w-20 bg-gray-100 rounded-lg animate-pulse" />
                      <div className="h-9 w-20 bg-gray-100 rounded-lg animate-pulse" />
                    </div>
                    <div className="h-[250px] bg-gray-100 rounded-xl animate-pulse" />
                  </div>
                ) : monthlyEmissions.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={monthlyEmissions}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      tickFormatter={(value) => {
                        const parts = value.split('-');
                        return parts.length >= 2 ? parts[1] : value;
                      }}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#6b7280' }}
                      tickFormatter={(value) => `${(value / 1000).toFixed(1)}k`}
                    />
                    <Tooltip 
                      formatter={(value: number) => [`${value.toLocaleString()} tCO₂e`, chartScope === 'scope1' ? 'Scope 1' : chartScope === 'scope2' ? 'Scope 2' : 'Total']}
                      labelStyle={{ color: '#374151', fontWeight: 600 }}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey={chartScope} 
                      stroke={chartScope === 'scope1' ? '#f97316' : chartScope === 'scope2' ? '#3b82f6' : '#10b981'}
                      strokeWidth={2}
                      dot={{ fill: chartScope === 'scope1' ? '#f97316' : chartScope === 'scope2' ? '#3b82f6' : '#10b981', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-gray-400">
                  No monthly emissions data available
                </div>
              )}
            </div>

            {/* Energy Breakdown Table */}
            {(() => {
              if (projectDataLoading) {
                return (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <Zap size={20} className="text-emerald-600" />
                      Energy Breakdown
                    </h3>
                    <div className="space-y-3">
                      {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="h-8 bg-gray-100 rounded animate-pulse" />
                      ))}
                    </div>
                  </div>
                );
              }
              
              if (!emissionsData) return null;
              
              const fuelTypes = ['electricity', 'natural_gas', 'diesel', 'coal', 'lpg', 'steam', 'fuel_oil'];
              const breakdown = fuelTypes
                .map(etype => ({
                  type: etype,
                  value: Number(emissionsData.by_fuel_type?.[etype] ?? 0)
                }))
                .filter(item => item.value > 0)
                .sort((a, b) => b.value - a.value);
              
              const total = breakdown.reduce((sum, item) => sum + item.value, 0);
              
              if (breakdown.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <Zap size={20} className="text-emerald-600" />
                      Energy Breakdown
                    </h3>
                    <div className="h-[200px] flex items-center justify-center text-gray-400">
                      No emissions data available
                    </div>
                  </div>
                );
              }
                
                  return (
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 overflow-hidden min-w-0">
                      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Zap size={20} className="text-emerald-600" />
                        Energy Breakdown
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[400px]">
                          <thead>
                            <tr className="border-b border-gray-100">
                              <th className="text-left px-2 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Energy Type</th>
                              <th className="text-right px-2 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Emissions</th>
                              <th className="text-right px-2 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest w-[50px]">%</th>
                              <th className="text-left px-2 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest w-[80px]">Visual</th>
                            </tr>
                          </thead>
                        <tbody className="divide-y divide-gray-50">
                          {breakdown.map(item => {
                            const pct = total > 0 ? (item.value / total) * 100 : 0;
                            const barColors: Record<string, string> = {
                              electricity: 'bg-yellow-500',
                              natural_gas: 'bg-orange-500',
                              diesel: 'bg-red-500',
                              coal: 'bg-gray-600',
                              lpg: 'bg-purple-500',
                              steam: 'bg-blue-500',
                              fuel_oil: 'bg-amber-600'
                            };
                            const dotColors: Record<string, string> = {
                              electricity: 'bg-yellow-400',
                              natural_gas: 'bg-orange-400',
                              diesel: 'bg-red-400',
                              coal: 'bg-gray-500',
                              lpg: 'bg-purple-400',
                              steam: 'bg-blue-400',
                              fuel_oil: 'bg-amber-500'
                            };
                            const barColor = barColors[item.type] || 'bg-gray-400';
                            const dotColor = dotColors[item.type] || 'bg-gray-400';
                            return (
                              <tr key={item.type} className="hover:bg-gray-50 transition-colors group">
                                <td className="px-2 py-2">
                                  <div className="flex items-center gap-2">
                                    <span className={cn("w-2 h-2 rounded-full", dotColor)} />
                                    <span className="text-sm font-medium text-gray-900 capitalize">{item.type.replace('_', ' ')}</span>
                                  </div>
                                </td>
                                <td className="px-2 py-2 text-right">
                                  <span className="text-sm font-bold text-gray-900">{item.value.toLocaleString()}</span>
                                </td>
                                <td className="px-2 py-2 text-right">
                                  <span className="text-sm text-gray-500">{pct.toFixed(1)}%</span>
                                </td>
                                <td className="px-2 py-2">
                                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div 
                                      className={cn("h-full rounded-full", barColor)}
                                      style={{ width: `${Math.max(pct, 5)}%` }}
                                    />
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot>
                          <tr className="border-t-2 border-gray-200 bg-gray-50">
                            <td className="px-2 py-2">
                              <span className="text-sm font-bold text-gray-900">Total</span>
                            </td>
                            <td className="px-2 py-2 text-right">
                              <span className="text-sm font-bold text-gray-900">{total.toLocaleString()}</span>
                            </td>
                            <td className="px-2 py-2 text-right">
                              <span className="text-sm font-bold text-gray-900">100%</span>
                            </td>
                            <td className="px-2 py-2"></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
              );
            })()}

            {/* Methodology Panel */}
            {projectDataLoading ? (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Info size={20} className="text-emerald-600" />
                  Methodology
                </h3>
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-4 h-4 bg-gray-100 rounded-full animate-pulse" />
                      <div className="h-4 bg-gray-100 rounded flex-1 animate-pulse" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Info size={20} className="text-emerald-600" />
                  Methodology
                </h3>
                {methodology ? (
                  <div>
                    <p className="text-sm font-semibold text-gray-800 mb-3">
                      {methodology.method_type}
                    </p>
                    <ul className="space-y-3">
                      {methodology.summary.map((line, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-sm text-gray-600">
                          <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    <li className="flex items-start gap-3 text-sm text-gray-600">
                      <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span>Emissions calculated using default factors (IEA 2025)</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-gray-600">
                      <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span>Scope 2 calculated using grid factor for {project?.factory_country || 'Unknown'}</span>
                    </li>
                    <li className="flex items-start gap-3 text-sm text-gray-600">
                      <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span>No supplier-specific data provided</span>
                    </li>
                  </ul>
                )}
              </div>
            )}

          </div>

          {/* Data Quality Panel - Full Width Below */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Activity size={20} className="text-emerald-600" />
              Data Quality
            </h3>
            {validationData ? (
              <div className="space-y-5">
                {/* Overall Quality Score */}
                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl border border-emerald-100">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Overall Score</p>
                    <p className="text-3xl font-black text-gray-900">
                      {Math.round(((validationData.completeness || 0) * 0.4 + (validationData.confidence_avg || 0.8) * 0.35 + (validationData.consistency_score || 1) * 0.25) * 100)}%
                    </p>
                  </div>
                  <span className={cn(
                    "px-4 py-2 rounded-full text-lg font-bold",
                    validationData.quality === 'high' ? 'bg-emerald-100 text-emerald-700' :
                    validationData.quality === 'medium' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  )}>
                    {validationData.quality.toUpperCase()}
                  </span>
                </div>
                
                {/* Score Breakdown */}
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-gray-700">Score Breakdown</p>
                  
                  {/* Completeness */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Completeness</span>
                      <span className="font-medium text-gray-900">{((validationData.completeness || 0) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.completeness || 0) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  {/* Confidence Avg */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Confidence Avg</span>
                      <span className="font-medium text-gray-900">{((validationData.confidence_avg || 0.8) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.confidence_avg || 0.8) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  {/* Consistency */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Consistency</span>
                      <span className="font-medium text-gray-900">{((validationData.consistency_score || 1) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-purple-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.consistency_score || 1) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Completeness Warnings */}
                {(validationData.completeness_warnings?.length || 0) > 0 && (
                  <div className="border border-emerald-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowCompletenessWarnings(!showCompletenessWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-emerald-800 flex items-center gap-2">
                        <Activity size={16} />
                        Completeness ({validationData.completeness_warnings?.length || 0})
                      </span>
                      {showCompletenessWarnings ? <ChevronUp size={16} className="text-emerald-600" /> : <ChevronDown size={16} className="text-emerald-600" />}
                    </button>
                    {showCompletenessWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-emerald-50">
                        {validationData.completeness_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-emerald-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {/* Confidence Warnings */}
                {(validationData.confidence_warnings?.length || 0) > 0 && (
                  <div className="border border-blue-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowConfidenceWarnings(!showConfidenceWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-blue-800 flex items-center gap-2">
                        <Activity size={16} />
                        Confidence ({validationData.confidence_warnings?.length || 0})
                      </span>
                      {showConfidenceWarnings ? <ChevronUp size={16} className="text-blue-600" /> : <ChevronDown size={16} className="text-blue-600" />}
                    </button>
                    {showConfidenceWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-blue-50">
                        {validationData.confidence_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-blue-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {/* Consistency Warnings */}
                {(validationData.consistency_warnings?.length || 0) > 0 && (
                  <div className="border border-purple-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowConsistencyWarnings(!showConsistencyWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-purple-50 hover:bg-purple-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-purple-800 flex items-center gap-2">
                        <Activity size={16} />
                        Consistency ({validationData.consistency_warnings?.length || 0})
                      </span>
                      {showConsistencyWarnings ? <ChevronUp size={16} className="text-purple-600" /> : <ChevronDown size={16} className="text-purple-600" />}
                    </button>
                    {showConsistencyWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-purple-50">
                        {validationData.consistency_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-purple-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-purple-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : projectDataLoading ? (
              <div className="space-y-5">
                {/* Overall Score Skeleton */}
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Overall Score</p>
                    <div className="h-10 w-24 bg-gray-200 rounded animate-pulse" />
                  </div>
                  <div className="h-8 w-20 bg-gray-200 rounded-full animate-pulse" />
                </div>
                
                {/* Score Breakdown Skeleton */}
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-gray-400">Score Breakdown</p>
                  {[1, 2, 3].map(i => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between">
                        <div className="h-4 w-24 bg-gray-100 rounded animate-pulse" />
                        <div className="h-4 w-10 bg-gray-100 rounded animate-pulse" />
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full w-2/3 bg-gray-200 rounded-full animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-gray-400">
                No validation data available
              </div>
            )}
          </div>
        </div>
      )}

      {/* CBAM Reports Section - Redesigned */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl flex items-center justify-center">
              <FileText size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">CBAM Reports</h2>
              <p className="text-sm text-gray-500">Generate and manage EU-compliant CBAM reports</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-5 gap-6">
          {/* Validation Summary */}
          {projectDataLoading ? (
            <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Activity size={20} className="text-emerald-600" />
                Data Quality
              </h3>
              <div className="space-y-5">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Overall Score</p>
                    <div className="h-10 w-24 bg-gray-200 rounded animate-pulse" />
                  </div>
                  <div className="h-8 w-20 bg-gray-200 rounded-full animate-pulse" />
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-gray-400">Score Breakdown</p>
                  {[1, 2, 3].map(i => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between">
                        <div className="h-4 w-24 bg-gray-100 rounded animate-pulse" />
                        <div className="h-4 w-10 bg-gray-100 rounded animate-pulse" />
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full w-2/3 bg-gray-200 rounded-full animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : validationData ? (
            <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Activity size={20} className="text-emerald-600" />
                Data Quality
              </h3>
              <div className="space-y-5">
                {/* Overall Quality Score */}
                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl border border-emerald-100">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Overall Score</p>
                    <p className="text-3xl font-black text-gray-900">
                      {Math.round(((validationData.completeness || 0) * 0.4 + (validationData.confidence_avg || 0.8) * 0.35 + (validationData.consistency_score || 1) * 0.25) * 100)}%
                    </p>
                  </div>
                  <span className={cn(
                    "px-4 py-2 rounded-full text-lg font-bold",
                    validationData.quality === 'high' ? 'bg-emerald-100 text-emerald-700' :
                    validationData.quality === 'medium' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  )}>
                    {validationData.quality.toUpperCase()}
                  </span>
                </div>
                
                {/* Score Breakdown */}
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-gray-700">Score Breakdown</p>
                  
                  {/* Completeness */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Completeness</span>
                      <span className="font-medium text-gray-900">{((validationData.completeness || 0) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.completeness || 0) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  {/* Confidence Avg */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Confidence Avg</span>
                      <span className="font-medium text-gray-900">{((validationData.confidence_avg || 0.8) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.confidence_avg || 0.8) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  {/* Consistency */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Consistency</span>
                      <span className="font-medium text-gray-900">{((validationData.consistency_score || 1) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-purple-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.consistency_score || 1) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Completeness Warnings */}
                {(validationData.completeness_warnings?.length || 0) > 0 && (
                  <div className="border border-emerald-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowCompletenessWarnings(!showCompletenessWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-emerald-800 flex items-center gap-2">
                        <Activity size={16} />
                        Completeness ({validationData.completeness_warnings?.length || 0})
                      </span>
                      {showCompletenessWarnings ? <ChevronUp size={16} className="text-emerald-600" /> : <ChevronDown size={16} className="text-emerald-600" />}
                    </button>
                    {showCompletenessWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-emerald-50">
                        {validationData.completeness_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-emerald-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {/* Confidence Warnings */}
                {(validationData.confidence_warnings?.length || 0) > 0 && (
                  <div className="border border-blue-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowConfidenceWarnings(!showConfidenceWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-blue-800 flex items-center gap-2">
                        <Activity size={16} />
                        Confidence ({validationData.confidence_warnings?.length || 0})
                      </span>
                      {showConfidenceWarnings ? <ChevronUp size={16} className="text-blue-600" /> : <ChevronDown size={16} className="text-blue-600" />}
                    </button>
                    {showConfidenceWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-blue-50">
                        {validationData.confidence_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-blue-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {/* Consistency Warnings */}
                {(validationData.consistency_warnings?.length || 0) > 0 && (
                  <div className="border border-purple-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowConsistencyWarnings(!showConsistencyWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-purple-50 hover:bg-purple-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-purple-800 flex items-center gap-2">
                        <Activity size={16} />
                        Consistency ({validationData.consistency_warnings?.length || 0})
                      </span>
                      {showConsistencyWarnings ? <ChevronUp size={16} className="text-purple-600" /> : <ChevronDown size={16} className="text-purple-600" />}
                    </button>
                    {showConsistencyWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-purple-50">
                        {validationData.consistency_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-purple-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-purple-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : validationData ? (
            <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Activity size={20} className="text-emerald-600" />
                Data Quality
              </h3>
              <div className="space-y-5">
                {/* Overall Quality Score */}
                <div className="flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl border border-emerald-100">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Overall Score</p>
                    <p className="text-3xl font-black text-gray-900">
                      {Math.round(((validationData.completeness || 0) * 0.4 + (validationData.confidence_avg || 0.8) * 0.35 + (validationData.consistency_score || 1) * 0.25) * 100)}%
                    </p>
                  </div>
                  <span className={cn(
                    "px-4 py-2 rounded-full text-lg font-bold",
                    validationData.quality === 'high' ? 'bg-emerald-100 text-emerald-700' :
                    validationData.quality === 'medium' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  )}>
                    {validationData.quality.toUpperCase()}
                  </span>
                </div>
                
                {/* Score Breakdown */}
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-gray-700">Score Breakdown</p>
                  
                  {/* Completeness */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Completeness</span>
                      <span className="font-medium text-gray-900">{((validationData.completeness || 0) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.completeness || 0) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  {/* Confidence Avg */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Confidence Avg</span>
                      <span className="font-medium text-gray-900">{((validationData.confidence_avg || 0.8) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.confidence_avg || 0.8) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  {/* Consistency */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Consistency</span>
                      <span className="font-medium text-gray-900">{((validationData.consistency_score || 1) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-purple-500 rounded-full transition-all duration-500"
                        style={{ width: `${(validationData.consistency_score || 1) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
                
                {/* Completeness Warnings */}
                {(validationData.completeness_warnings?.length || 0) > 0 && (
                  <div className="border border-emerald-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowCompletenessWarnings(!showCompletenessWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-emerald-800 flex items-center gap-2">
                        <Activity size={16} />
                        Completeness ({validationData.completeness_warnings?.length || 0})
                      </span>
                      {showCompletenessWarnings ? <ChevronUp size={16} className="text-emerald-600" /> : <ChevronDown size={16} className="text-emerald-600" />}
                    </button>
                    {showCompletenessWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-emerald-50">
                        {validationData.completeness_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-emerald-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {/* Confidence Warnings */}
                {(validationData.confidence_warnings?.length || 0) > 0 && (
                  <div className="border border-blue-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowConfidenceWarnings(!showConfidenceWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-blue-800 flex items-center gap-2">
                        <Activity size={16} />
                        Confidence ({validationData.confidence_warnings?.length || 0})
                      </span>
                      {showConfidenceWarnings ? <ChevronUp size={16} className="text-blue-600" /> : <ChevronDown size={16} className="text-blue-600" />}
                    </button>
                    {showConfidenceWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-blue-50">
                        {validationData.confidence_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-blue-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {/* Consistency Warnings */}
                {(validationData.consistency_warnings?.length || 0) > 0 && (
                  <div className="border border-purple-200 rounded-xl overflow-hidden">
                    <button 
                      onClick={() => setShowConsistencyWarnings(!showConsistencyWarnings)}
                      className="w-full flex items-center justify-between p-3 bg-purple-50 hover:bg-purple-100 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-medium text-purple-800 flex items-center gap-2">
                        <Activity size={16} />
                        Consistency ({validationData.consistency_warnings?.length || 0})
                      </span>
                      {showConsistencyWarnings ? <ChevronUp size={16} className="text-purple-600" /> : <ChevronDown size={16} className="text-purple-600" />}
                    </button>
                    {showConsistencyWarnings && (
                      <div className="max-h-40 overflow-y-auto p-3 bg-white divide-y divide-purple-50">
                        {validationData.consistency_warnings?.map((warning, i) => (
                          <div key={i} className="py-2 flex items-start gap-3 first:pt-0 last:pb-0">
                            <AlertCircle size={14} className="text-purple-500 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-purple-800">{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* Generate Report Buttons */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <FileText size={20} className="text-emerald-600" />
              Generate New Report
            </h3>
            
            {generateError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
                {generateError}
              </div>
            )}

            {generateSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-600 flex items-center gap-2">
                <CheckCircle2 size={16} />
                Report generated successfully!
              </div>
            )}

            <div className="flex flex-col gap-3">
              <button
                onClick={async () => {
                  setIsGenerating(true);
                  setGenerateError(null);
                  setGenerateSuccess(false);
                  try {
                    await generateReport('transitional');
                    setGenerateSuccess(true);
                    setTimeout(() => setGenerateSuccess(false), 3000);
                  } catch (err) {
                    setGenerateError(err instanceof Error ? err.message : 'Failed to generate');
                  } finally {
                    setIsGenerating(false);
                  }
                }}
                disabled={isGenerating}
                className="w-full px-6 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
                Generate Annual Report
              </button>
              <button
                onClick={async () => {
                  setIsGenerating(true);
                  setGenerateError(null);
                  setGenerateSuccess(false);
                  try {
                    await generateQuarterlyReports();
                    setGenerateSuccess(true);
                    setTimeout(() => setGenerateSuccess(false), 3000);
                  } catch (err) {
                    setGenerateError(err instanceof Error ? err.message : 'Failed to generate');
                  } finally {
                    setIsGenerating(false);
                  }
                }}
                disabled={isGenerating}
                className="w-full px-6 py-4 bg-purple-500 hover:bg-purple-600 disabled:opacity-50 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Calendar size={18} />}
                Generate Quarterly Reports
              </button>
              <button
                onClick={async () => {
                  if (!id) return;
                  setExplainLoading(true);
                  try {
                    const { data: { session } } = await supabase.auth.getSession();
                    if (!session) return;
                    
                    const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/projects/${id}/explain`, {
                      headers: { 'Authorization': `Bearer ${session.access_token}` }
                    });
                    
                    if (response.ok) {
                      const json = await response.json();
                      setReportExplanation(json.explanation);
                      setShowExplainModal(true);
                    }
                  } catch (err) {
                    console.error('Failed to get explanation:', err);
                  } finally {
                    setExplainLoading(false);
                  }
                }}
                disabled={explainLoading}
                className="flex-1 px-6 py-4 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                {explainLoading ? <Loader2 size={18} className="animate-spin" /> : <Activity size={18} />}
                Explain Report
              </button>
              <button
                onClick={async () => {
                  if (!id) return;
                  setInsightsLoading(true);
                  try {
                    const { data: { session } } = await supabase.auth.getSession();
                    if (!session) return;
                    
                    const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/projects/${id}/insights`, {
                      headers: { 'Authorization': `Bearer ${session.access_token}` }
                    });
                    
                    if (response.ok) {
                      const json = await response.json();
                      setReportInsights(json.insights);
                      setShowInsightsModal(true);
                    }
                  } catch (err) {
                    console.error('Failed to get insights:', err);
                  } finally {
                    setInsightsLoading(false);
                  }
                }}
                disabled={insightsLoading}
                className="flex-1 px-6 py-4 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-xl text-sm font-bold text-white transition-colors flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                {insightsLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                AI Insights
              </button>
            </div>
          </div>
          </div>

          {/* Generated Reports Grid */}
          {reportsLoading ? (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4">Generated Reports</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gray-100 rounded-xl animate-pulse" />
                      <div className="flex-1">
                        <div className="flex gap-2 mb-2">
                          <div className="h-5 w-16 bg-gray-100 rounded-full animate-pulse" />
                          <div className="h-5 w-20 bg-gray-100 rounded-full animate-pulse" />
                        </div>
                        <div className="h-4 w-32 bg-gray-100 rounded animate-pulse mb-2" />
                        <div className="h-3 w-24 bg-gray-100 rounded animate-pulse" />
                      </div>
                    </div>
                    <div className="mt-4 flex justify-end">
                      <div className="h-10 w-10 bg-gray-100 rounded-xl animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : reports.length > 0 ? (
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4">Generated Reports</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reports.map((report) => (
                  <ReportCard key={report.id} report={report} onDownload={downloadExcel} onViewDetails={setSelectedReport} downloadingReportId={downloadingReportId} />
                ))}
              </div>
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
              <FileText size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500 font-medium">No reports generated yet</p>
              <p className="text-sm text-gray-400 mt-1">Generate your first CBAM report above</p>
            </div>
          ) : null}
        </div>
      )}

      {/* Energy Data & Upload Sections - Only show on energy tab */}
      {activeTab === 'energy' && (
      <div className="grid lg:grid-cols-3 gap-10">
        {/* Left: Upload & Queue */}
        <div className="lg:col-span-1 space-y-8">
          <section>
            <div 
              {...getRootProps()} 
              className={cn(
                "relative group cursor-pointer transition-all duration-300",
                "bg-white border-2 border-dashed rounded-[2.5rem] p-8 text-center",
                isDragActive ? "border-emerald-500 bg-emerald-50/50 scale-[0.99]" : "border-gray-200 hover:border-emerald-400 hover:bg-gray-50/50"
              )}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-4">
                <div className={cn(
                  "w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-500",
                  isDragActive ? "bg-emerald-500 text-white rotate-12" : "bg-emerald-50 text-emerald-600 group-hover:rotate-6"
                )}>
                  <Plus size={28} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Upload Energy Bills</h3>
                  <p className="text-xs text-gray-500 mt-1 font-medium">PDF, PNG, JPG, CSV, Excel</p>
                </div>
              </div>
            </div>
          </section>

          {/* Duplicate Warning */}
          <AnimatePresence>
            {result?.duplicates_found && result.duplicates_found.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4"
              >
                <h4 className="font-bold text-yellow-800 flex items-center gap-2 text-sm">
                  <AlertTriangle size={16} />
                  Duplicate Data Detected
                </h4>
                <p className="text-xs text-yellow-700 mt-1">
                  {result.duplicates_found.length} record(s) were duplicates and saved as disabled:
                </p>
                <ul className="mt-2 space-y-1">
                  {result.duplicates_found.map((dup: any, i: number) => (
                    <li key={i} className="text-xs text-yellow-700">
                      • {dup.energy_type} for {dup.period_month} ({dup.value})
                    </li>
                  ))}
                </ul>
                <button 
                  onClick={() => setResult(null)} 
                  className="mt-3 text-xs text-yellow-600 hover:text-yellow-800 font-medium cursor-pointer"
                >
                  Dismiss
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {queue.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-widest flex items-center gap-2">
                  <Clock size={16} className="text-emerald-600" />
                  Processing Queue
                </h3>
                <div className="space-y-3">
                  {queue.map((item, i) => (
                    <QueueItem key={i} item={item} />
                  ))}
                </div>
              </section>
            )}
          </AnimatePresence>

          {/* File Management Section */}
          {uploadedFiles.length > 0 && (
            <section>
              <button
                onClick={() => setShowFileManagement(!showFileManagement)}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50/50 to-white rounded-2xl border border-emerald-100 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-emerald-100 rounded-xl flex items-center justify-center">
                    <FolderOpen size={18} className="text-emerald-600" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900">Uploaded Files</h3>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200/50">{uploadedFiles.length}</span>
                </div>
                {showFileManagement ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
              </button>
              <AnimatePresence>
                {showFileManagement && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 space-y-3"
                  >
                    {/* Summary Stats */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Total Files</p>
                        <p className="text-lg font-black text-emerald-700">{uploadedFiles.length}</p>
                      </div>
                      <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
                        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Total Records</p>
                        <p className="text-lg font-black text-blue-700">{uploadedFiles.reduce((a, f) => a + f.record_count, 0)}</p>
                      </div>
                    </div>
                    {uploadedFiles.map(file => (
                      <div 
                        key={file.source_file} 
                        onClick={() => setSelectedFile(file)}
                        className="bg-white rounded-xl p-3.5 border border-gray-100 shadow-sm hover:border-emerald-200 hover:shadow-md transition-all group cursor-pointer"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-50 transition-colors">
                            <FileText size={14} className="text-gray-400 group-hover:text-emerald-500 transition-colors" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-gray-900 truncate">{file.source_file}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-medium text-emerald-600">{file.active_count}/{file.record_count} active</span>
                              <span className="text-gray-300">•</span>
                              <div className="flex gap-1 flex-wrap">
                                {file.energy_types.map(type => (
                                  <span key={type} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 font-medium">{type}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => setConfirmToggle({ file: file.source_file, count: file.record_count })}
                            className={cn(
                              "text-xs font-medium px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap border cursor-pointer",
                              file.active_count > 0
                                ? "text-red-500/70 hover:text-red-600 bg-red-50/50 hover:bg-red-100 border-red-200/30 hover:border-red-200"
                                : "text-emerald-500/70 hover:text-emerald-600 bg-emerald-50/50 hover:bg-emerald-100 border-emerald-200/30 hover:border-emerald-200"
                            )}
                          >
                            {file.active_count > 0 ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}
        </div>

        {/* Right: Energy Data Table */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Energy Consumption</h2>
            <div className="px-4 py-1.5 bg-gray-100 rounded-full text-[10px] font-bold text-gray-500 uppercase tracking-widest">
              {energyRecords.length} Records
            </div>
          </div>

          {energyLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="animate-spin text-emerald-600" size={32} />
            </div>
          ) : energyRecords.length > 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              {/* Filter Bar */}
              <div className="px-6 py-4 border-b border-gray-100">
                <div className="flex flex-wrap gap-3 items-center">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search by filename..."
                      value={searchTerm}
                      onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                  <select
                    value={filterType}
                    onChange={e => { setFilterType(e.target.value); setCurrentPage(1); }}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white cursor-pointer"
                  >
                    <option value="all">All Types</option>
                    <option value="electricity">Electricity</option>
                    <option value="natural_gas">Natural Gas</option>
                    <option value="diesel">Diesel</option>
                    <option value="coal">Coal</option>
                    <option value="lpg">LPG</option>
                    <option value="steam">Steam</option>
                    <option value="fuel_oil">Fuel Oil</option>
                  </select>
                  <select
                    value={filterStatus}
                    onChange={e => { setFilterStatus(e.target.value); setCurrentPage(1); }}
                    className="px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white cursor-pointer"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="disabled">Disabled</option>
                  </select>
                  <button
                    onClick={() => {
                      if (sortField === 'date') {
                        setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
                      } else {
                        setSortField('date');
                        setSortDir('desc');
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    {sortField === 'date' ? (
                      sortDir === 'desc' ? <ArrowDown size={14} /> : <ArrowUp size={14} />
                    ) : (
                      <ArrowUpDown size={14} />
                    )}
                    Date
                  </button>
                </div>
              </div>

              {/* Table */}
              <table className="w-full text-sm table-fixed">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[22%]">File</th>
                    <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[14%]">Energy Type</th>
                    <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[14%]">Value</th>
                    <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[10%]">Period</th>
                    <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[10%]">Confidence</th>
                    <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[12%]">Status</th>
                    <th className="text-right px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[18%]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(() => {
                    let filtered = energyRecords;
                    if (filterType !== 'all') {
                      filtered = filtered.filter(r => r.energy_type === filterType);
                    }
                    if (filterStatus === 'active') {
                      filtered = filtered.filter(r => r.is_active !== false);
                    } else if (filterStatus === 'disabled') {
                      filtered = filtered.filter(r => r.is_active === false);
                    }
                    if (searchTerm) {
                      filtered = filtered.filter(r => r.source_file.toLowerCase().includes(searchTerm.toLowerCase()));
                    }
                    filtered.sort((a, b) => {
                      if (sortField === 'date') {
                        const dateA = a.created_at || '';
                        const dateB = b.created_at || '';
                        return sortDir === 'desc' ? dateB.localeCompare(dateA) : dateA.localeCompare(dateB);
                      } else if (sortField === 'value') {
                        return sortDir === 'desc' 
                          ? (b.metric_value || 0) - (a.metric_value || 0)
                          : (a.metric_value || 0) - (b.metric_value || 0);
                      } else if (sortField === 'type') {
                        return sortDir === 'desc'
                          ? (b.energy_type || '').localeCompare(a.energy_type || '')
                          : (a.energy_type || '').localeCompare(b.energy_type || '');
                      }
                      return 0;
                    });

                    const totalPages = Math.ceil(filtered.length / pageSize);
                    const paginatedRecords = filtered.slice(
                      (currentPage - 1) * pageSize,
                      currentPage * pageSize
                    );

                    if (filtered.length === 0) {
                      return (
                        <tr>
                          <td colSpan={7} className="text-center py-12 text-gray-400">
                            No records match your filters
                          </td>
                        </tr>
                      );
                    }

                        return paginatedRecords.map(record => {
                          const isActive = record.is_active !== false;
                          return (
                            <tr 
                              key={record.id} 
                              onClick={() => setSelectedRecord(record)}
                              className={cn(
                                "transition-colors cursor-pointer",
                                isActive ? "hover:bg-emerald-50" : "opacity-60"
                              )}
                            >
                              <td className="px-4 py-3">
                                <p className={cn("text-sm font-medium truncate", !isActive && "line-through text-gray-400")}>
                                  {record.source_file}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase", energyTypeColors[record.energy_type] || 'bg-gray-100 text-gray-600')}>
                                  {record.energy_type?.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <p className={cn("text-sm font-bold", !isActive && "line-through text-gray-400")}>
                                  {record.metric_value?.toLocaleString()} <span className="text-xs font-medium text-gray-400">{record.metric_unit}</span>
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-sm text-gray-600">{record.period_month || 'N/A'}</p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-sm font-medium">{((record.extraction_confidence || record.confidence_score || 0.8) * 100).toFixed(0)}%</p>
                              </td>
                              <td className="px-4 py-3">
                                {isActive ? (
                                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
                                    <CheckCircle2 size={12} /> Active
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                                    <XCircle size={12} /> Disabled
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={(e) => { e.stopPropagation(); setConfirmToggleRecord({ record }); }}
                                  className={cn(
                                    "p-1.5 rounded-lg transition-colors cursor-pointer",
                                    isActive 
                                      ? "text-gray-400 hover:text-red-500 hover:bg-red-50" 
                                      : "text-green-500 hover:text-green-600 hover:bg-green-50"
                                  )}
                                  title={isActive ? "Disable record" : "Enable record"}
                                >
                                  {isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                                </button>
                              </td>
                            </tr>
                          );
                        });
                  })()}
                </tbody>
              </table>

              {/* Pagination */}
              {(() => {
                let filtered = energyRecords;
                if (filterType !== 'all') filtered = filtered.filter(r => r.energy_type === filterType);
                if (filterStatus === 'active') filtered = filtered.filter(r => r.is_active !== false);
                else if (filterStatus === 'disabled') filtered = filtered.filter(r => r.is_active === false);
                if (searchTerm) filtered = filtered.filter(r => r.source_file.toLowerCase().includes(searchTerm.toLowerCase()));
                const totalPages = Math.ceil(filtered.length / pageSize);
                if (totalPages <= 1) return null;
                const startIdx = (currentPage - 1) * pageSize + 1;
                const endIdx = Math.min(currentPage * pageSize, filtered.length);
                return (
                  <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100 bg-gray-50/50">
                    <p className="text-xs text-gray-500">
                      Showing {startIdx}-{endIdx} of {filtered.length}
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                      >
                        Previous
                      </button>
                      {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                        let page: number;
                        if (totalPages <= 5) {
                          page = i + 1;
                        } else if (currentPage <= 3) {
                          page = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          page = totalPages - 4 + i;
                        } else {
                          page = currentPage - 2 + i;
                        }
                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={cn(
                              "w-8 h-8 text-xs font-medium rounded-lg transition-colors cursor-pointer",
                              currentPage === page
                                ? "bg-emerald-100 text-emerald-700"
                                : "text-gray-600 hover:bg-gray-100"
                            )}
                          >
                            {page}
                          </button>
                        );
                      })}
                      <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="bg-white rounded-[2.5rem] border border-gray-100 border-dashed p-20 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 mx-auto mb-4">
                <Clock size={32} />
              </div>
              <h4 className="text-lg font-bold text-gray-900">No energy data yet</h4>
              <p className="text-gray-500 text-sm mt-1">Upload your first energy bill for this project.</p>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Settings Tab - Inline ProjectSettings */}
      {activeTab === 'settings' && id && (
        <ProjectSettings />
      )}

      {/* Confirmation Dialog - Toggle File */}
      <AnimatePresence>
        {confirmToggle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setConfirmToggle(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                  <AlertTriangle size={20} className="text-red-500" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Toggle File Records</h3>
              </div>
              <p className="text-sm text-gray-600 mb-6">
                This will {uploadedFiles.find(f => f.source_file === confirmToggle.file)?.active_count !== 0 ? 'disable' : 'enable'} all {confirmToggle.count} records from "<span className="font-medium">{confirmToggle.file}</span>". 
                {uploadedFiles.find(f => f.source_file === confirmToggle.file)?.active_count !== 0 && ' Disabled records will be excluded from all calculations and reports.'}
              </p>
              <div className="flex gap-3 justify-end">
                <button 
                  onClick={() => setConfirmToggle(null)} 
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={async () => {
                    await toggleFileRecordsAction(confirmToggle.file);
                    setConfirmToggle(null);
                  }}
                  disabled={toggleLoading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {toggleLoading && <Loader2 size={16} className="animate-spin" />}
                  {toggleLoading ? 'Loading...' : 'Confirm'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog - Toggle Record */}
      <AnimatePresence>
        {confirmToggleRecord && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setConfirmToggleRecord(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                  <AlertTriangle size={20} className="text-red-500" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Toggle Record</h3>
              </div>
              <p className="text-sm text-gray-600 mb-6">
                {confirmToggleRecord.record.is_active !== false 
                  ? `Disable this ${confirmToggleRecord.record.energy_type} record (${confirmToggleRecord.record.metric_value} ${confirmToggleRecord.record.metric_unit}) for ${confirmToggleRecord.record.period_month}? It will be excluded from all calculations and reports.`
                  : `Enable this ${confirmToggleRecord.record.energy_type} record (${confirmToggleRecord.record.metric_value} ${confirmToggleRecord.record.metric_unit}) for ${confirmToggleRecord.record.period_month}?`
                }
              </p>
              <div className="flex gap-3 justify-end">
                <button 
                  onClick={() => setConfirmToggleRecord(null)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={async () => {
                    await toggleRecord(confirmToggleRecord.record.id);
                    setConfirmToggleRecord(null);
                  }}
                  disabled={toggleLoading}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {toggleLoading && <Loader2 size={16} className="animate-spin" />}
                  {toggleLoading ? 'Loading...' : 'Confirm'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Record Detail Modal */}
      <AnimatePresence>
        {selectedRecord && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedRecord(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", energyTypeColors[selectedRecord.energy_type] || "bg-gray-100")}>
                    <Zap size={24} className={energyTypeColors[selectedRecord.energy_type]?.split(' ')[1] || "text-gray-600"} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 capitalize">{selectedRecord.energy_type?.replace('_', ' ')}</h3>
                    <p className="text-xs text-gray-500">Record Details</p>
                  </div>
                </div>
                <button onClick={() => setSelectedRecord(null)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <XCircle size={20} className="text-gray-400" />
                </button>
              </div>
              
              {/* Status Badge */}
              <div className="mb-6">
                <span className={cn(
                  "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold",
                  selectedRecord.is_active !== false 
                    ? "bg-emerald-100 text-emerald-700" 
                    : "bg-gray-100 text-gray-500"
                )}>
                  {selectedRecord.is_active !== false ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  {selectedRecord.is_active !== false ? 'Active' : 'Disabled'}
                </span>
              </div>
              
              {/* Info Cards */}
              <div className="space-y-4">
                {/* Value & Period */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Gauge size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Value</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{selectedRecord.metric_value?.toLocaleString()}</p>
                    <p className="text-sm font-medium text-gray-500">{selectedRecord.metric_unit}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Period</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{selectedRecord.period_month || 'N/A'}</p>
                    <p className="text-sm font-medium text-gray-500">Month</p>
                  </div>
                </div>
                
                {/* Source File */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText size={16} className="text-gray-400" />
                    <p className="text-xs font-medium text-gray-400 uppercase">Source File</p>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 truncate">{selectedRecord.source_file}</p>
                </div>
                
                {/* Confidence & Method */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Target size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Confidence</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{((selectedRecord.extraction_confidence || selectedRecord.confidence_score || 0.8) * 100).toFixed(0)}%</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Flame size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Method</p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 capitalize">{selectedRecord.extraction_method?.replace('_', ' ') || 'AI Extraction'}</p>
                  </div>
                </div>

                {/* Open File Button */}
                {selectedRecord.source_file_url && (
                  <div className="pt-4">
                    <a
                      href={selectedRecord.source_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-emerald-200 hover:shadow-xl"
                    >
                      <ExternalLink size={18} />
                      Open Source File
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File Detail Modal */}
      <AnimatePresence>
        {selectedFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedFile(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
                    <FileText size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">File Details</h3>
                    <p className="text-xs text-gray-500">Uploaded file information</p>
                  </div>
                </div>
                <button onClick={() => setSelectedFile(null)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <XCircle size={20} className="text-gray-400" />
                </button>
              </div>
              
              {/* Info Cards */}
              <div className="space-y-4">
                {/* File Name */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <FolderOpen size={16} className="text-gray-400" />
                    <p className="text-xs font-medium text-gray-400 uppercase">File Name</p>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 truncate">{selectedFile.source_file}</p>
                </div>
                
                {/* Records Count */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Total Records</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{selectedFile.record_count}</p>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 size={16} className="text-emerald-500" />
                      <p className="text-xs font-medium text-emerald-600 uppercase">Active Records</p>
                    </div>
                    <p className="text-lg font-bold text-emerald-700">{selectedFile.active_count}</p>
                  </div>
                </div>
                
                {/* Energy Types */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap size={16} className="text-gray-400" />
                    <p className="text-xs font-medium text-gray-400 uppercase">Energy Types</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedFile.energy_types?.map((type: string) => (
                      <span key={type} className="text-xs px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                        {type.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>
                
                {/* Periods */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center gap-2 mb-3">
                    <Calendar size={16} className="text-gray-400" />
                    <p className="text-xs font-medium text-gray-400 uppercase">Periods Covered</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedFile.periods?.map((period: string) => (
                      <span key={period} className="text-xs px-3 py-1.5 rounded-lg bg-gray-200 text-gray-700 font-medium">
                        {period}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Open File Button */}
                <div className="pt-4">
                  <button
                    onClick={() => {
                      const record = energyRecords.find(r => r.source_file === selectedFile.source_file);
                      if (record?.source_file_url) {
                        window.open(record.source_file_url, '_blank');
                      }
                    }}
                    className="flex items-center justify-center gap-2 w-full px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-emerald-200 hover:shadow-xl"
                  >
                    <ExternalLink size={18} />
                    Open Source File
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Details Modal */}
      <AnimatePresence>
        {selectedReport && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedReport(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
                    <FileText size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Report Details</h3>
                    <p className="text-xs text-gray-500">Generated CBAM report information</p>
                  </div>
                </div>
                <button onClick={() => setSelectedReport(null)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <XCircle size={20} className="text-gray-400" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Report Period */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar size={16} className="text-gray-400" />
                    <p className="text-xs font-medium text-gray-400 uppercase">Report Period</p>
                  </div>
                  <p className="text-sm font-semibold text-gray-900">
                    {selectedReport.reporting_period_start && selectedReport.reporting_period_end
                      ? `${new Date(selectedReport.reporting_period_start).toLocaleDateString()} - ${new Date(selectedReport.reporting_period_end).toLocaleDateString()}`
                      : 'N/A'}
                  </p>
                </div>

                {/* Emissions Summary */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Flame size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Total Emissions</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900">
                      {selectedReport.emissions_total.toLocaleString(undefined, { maximumFractionDigits: 2 })} tCO₂e
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Gauge size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Per Tonne</p>
                    </div>
                    <p className="text-lg font-bold text-gray-900">
                      {selectedReport.emissions_per_tonne.toLocaleString(undefined, { maximumFractionDigits: 4 })} tCO₂e/tne
                    </p>
                  </div>
                </div>

                {/* Scope Breakdown */}
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <p className="text-xs font-medium text-gray-400 uppercase mb-3">Scope Breakdown</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <p className="text-xs text-gray-500 mb-1">Scope 1 (Direct)</p>
                      <p className="text-sm font-bold text-gray-900">
                        {selectedReport.emissions_scope1?.toLocaleString(undefined, { maximumFractionDigits: 2 }) || '0'} tCO₂e
                      </p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <p className="text-xs text-gray-500 mb-1">Scope 2 (Indirect)</p>
                      <p className="text-sm font-bold text-gray-900">
                        {selectedReport.emissions_scope2?.toLocaleString(undefined, { maximumFractionDigits: 2 }) || '0'} tCO₂e
                      </p>
                    </div>
                  </div>
                </div>

                {/* Production & Quality */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Package size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Production Volume</p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedReport.production_volume?.toLocaleString() || '0'} {selectedReport.production_unit || 'tonnes'}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <Activity size={16} className="text-gray-400" />
                      <p className="text-xs font-medium text-gray-400 uppercase">Data Quality</p>
                    </div>
                    <span className={cn(
                      "inline-block px-2 py-1 rounded-full text-xs font-bold uppercase",
                      selectedReport.data_quality === 'high' ? 'bg-emerald-100 text-emerald-700' :
                      selectedReport.data_quality === 'medium' ? 'bg-amber-100 text-amber-700' :
                      'bg-red-100 text-red-700'
                    )}>
                      {selectedReport.data_quality || 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Status & Format */}
                <div className="flex gap-2 flex-wrap">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-xs font-bold uppercase",
                    selectedReport.status === 'draft' ? 'bg-gray-100 text-gray-600' :
                    selectedReport.status === 'verified' ? 'bg-blue-100 text-blue-700' :
                    selectedReport.status === 'submitted' ? 'bg-amber-100 text-amber-700' :
                    selectedReport.status === 'accepted' ? 'bg-emerald-100 text-emerald-700' :
                    'bg-red-100 text-red-700'
                  )}>
                    {selectedReport.status}
                  </span>
                  <span className={cn(
                    "px-3 py-1 rounded-full text-xs font-bold uppercase",
                    selectedReport.reporting_format === 'transitional' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                  )}>
                    {selectedReport.reporting_format}
                  </span>
                  {(selectedReport.json_report as any)?.reporting_period?.quarter && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-purple-100 text-purple-700">
                      {(selectedReport.json_report as any).reporting_period.quarter}
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-gray-100 text-gray-700">
                    Status: {selectedReport.status}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-100 text-emerald-700">
                    Format: {selectedReport.reporting_format}
                  </span>
                  {(selectedReport.json_report as any)?.methodology?.method_type && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-indigo-100 text-indigo-700">
                      {(selectedReport.json_report as any).methodology.method_type}
                    </span>
                  )}
                </div>

                {/* Download Button */}
                <button
                  onClick={() => { downloadExcel(selectedReport.id, selectedReport); }}
                  disabled={downloadingReportId === selectedReport.id}
                  className="flex items-center justify-center gap-2 w-full px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-emerald-200 hover:shadow-xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {downloadingReportId === selectedReport.id ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Downloading...
                    </>
                  ) : (
                    <>
                      <Download size={18} />
                      Download Excel Report
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Explain Report Modal */}
      <AnimatePresence>
        {showExplainModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowExplainModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center">
                    <Activity size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Report Explanation</h3>
                    <p className="text-xs text-gray-500">AI-generated explanation of your CBAM report</p>
                  </div>
                </div>
                <button onClick={() => setShowExplainModal(false)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <XCircle size={20} className="text-gray-400" />
                </button>
              </div>

              {explainLoading ? (
                <div className="space-y-4">
                  {/* Skeleton for Emission Structure */}
                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-5 border border-indigo-200">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-5 h-5 bg-indigo-200 rounded animate-pulse"></div>
                      <div className="h-4 w-32 bg-indigo-200 rounded animate-pulse"></div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-indigo-100 rounded animate-pulse"></div>
                      <div className="h-4 w-3/4 bg-indigo-100 rounded animate-pulse"></div>
                    </div>
                  </div>
                  {/* Skeleton for Key Contributors */}
                  <div className="bg-white rounded-xl p-5 border border-gray-200">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-5 h-5 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-4 w-28 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-gray-100 rounded animate-pulse"></div>
                      <div className="h-4 w-4/5 bg-gray-100 rounded animate-pulse"></div>
                    </div>
                  </div>
                  {/* Skeleton for Emission Types */}
                  <div className="bg-white rounded-xl p-5 border border-gray-200">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-5 h-5 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-4 w-32 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                    <div className="flex gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-4 w-full bg-gray-100 rounded animate-pulse"></div>
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-4 w-full bg-gray-100 rounded animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                  {/* Skeleton for Data Quality */}
                  <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-5 h-5 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-4 w-32 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                    <div className="h-4 w-48 bg-gray-100 rounded animate-pulse"></div>
                  </div>
                </div>
              ) : reportExplanation && typeof reportExplanation === 'object' ? (
                <div className="space-y-6">
                  {/* Emission Structure - Interpretation */}
                  {reportExplanation.emission_structure && (
                    <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-5 border border-indigo-200">
                      <h4 className="text-sm font-semibold text-indigo-800 mb-3 flex items-center gap-2">
                        <span>📖</span> Emission Structure
                      </h4>
                      <p className="text-sm text-indigo-700 leading-relaxed">
                        {reportExplanation.emission_structure}
                      </p>
                    </div>
                  )}

                  {/* Key Contributors - Interpretation */}
                  {reportExplanation.key_contributors && reportExplanation.key_contributors.length > 0 && (
                    <div className="bg-white rounded-xl p-5 border border-gray-200">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <span>🔑</span> Key Contributors
                      </h4>
                      <ul className="space-y-2">
                        {reportExplanation.key_contributors.map((item: string, idx: number) => (
                          <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                            <span className="text-indigo-500 mt-0.5">•</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Emission Types - Explanation */}
                  {reportExplanation.emission_types && (
                    <div className="bg-white rounded-xl p-5 border border-gray-200">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <span>📚</span> Emission Types Explained
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="bg-gray-800 text-white text-xs px-2 py-1 rounded font-semibold">Scope 1</div>
                          <p className="text-sm text-gray-600">{reportExplanation.emission_types.scope1}</p>
                        </div>
                        <div className="flex items-start gap-3">
                          <div className="bg-yellow-500 text-white text-xs px-2 py-1 rounded font-semibold">Scope 2</div>
                          <p className="text-sm text-gray-600">{reportExplanation.emission_types.scope2}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Data Quality Interpretation */}
                  {reportExplanation.data_quality_interpretation && (
                    <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <span>✅</span> Data Quality Interpretation
                      </h4>
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600">
                          {reportExplanation.data_quality_interpretation.level_interpretation}
                        </p>
                        {reportExplanation.data_quality_interpretation.completeness_note && (
                          <p className="text-sm text-gray-600">
                            {reportExplanation.data_quality_interpretation.completeness_note}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Legacy fallback for old format */}
                  {reportExplanation.summary && !reportExplanation.emission_structure && (
                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                      <p className="text-sm text-amber-800">Explanation format updating. Please regenerate.</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4">
                    <Activity size={24} className="text-indigo-400" />
                  </div>
                  <p className="text-gray-500 font-medium">No explanation available</p>
                  <p className="text-gray-400 text-sm mt-1">Click "Explain Report" to generate analysis</p>
                </div>
              )}

              <div className="mt-6 pt-4 border-t border-gray-100">
                <button
                  onClick={() => setShowExplainModal(false)}
                  className="w-full px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Insights Modal */}
      <AnimatePresence>
        {showInsightsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowInsightsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-violet-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl flex items-center justify-center">
                    <Sparkles size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">AI Insights</h3>
                    <p className="text-xs text-violet-600">Deep analysis with industry context</p>
                  </div>
                </div>
                <button onClick={() => setShowInsightsModal(false)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <XCircle size={20} className="text-gray-400" />
                </button>
              </div>

              {insightsLoading ? (
                <div className="space-y-4">
                  {/* Skeleton for Disclaimer */}
                  <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 flex items-start gap-3">
                    <div className="w-5 h-5 bg-amber-200 rounded animate-pulse"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-full bg-amber-100 rounded animate-pulse"></div>
                      <div className="h-3 w-3/4 bg-amber-100 rounded animate-pulse"></div>
                    </div>
                  </div>
                  {/* Skeleton for Data-Based Facts */}
                  <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                    <div className="h-4 w-32 bg-gray-200 rounded animate-pulse mb-3"></div>
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-gray-100 rounded animate-pulse"></div>
                      <div className="h-4 w-4/5 bg-gray-100 rounded animate-pulse"></div>
                    </div>
                  </div>
                  {/* Skeleton for Key Findings */}
                  <div className="space-y-3">
                    <div className="h-4 w-24 bg-gray-200 rounded animate-pulse"></div>
                    <div className="h-20 w-full bg-gray-100 rounded animate-pulse"></div>
                    <div className="h-16 w-full bg-gray-100 rounded animate-pulse"></div>
                  </div>
                  {/* Skeleton for Recommendations */}
                  <div className="bg-violet-50 rounded-xl p-5 border border-violet-200">
                    <div className="h-4 w-32 bg-violet-200 rounded animate-pulse mb-3"></div>
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-violet-100 rounded animate-pulse"></div>
                      <div className="h-4 w-4/5 bg-violet-100 rounded animate-pulse"></div>
                    </div>
                  </div>
                </div>
              ) : reportInsights && typeof reportInsights === 'object' ? (
                <div className="space-y-6">
                  {/* Disclaimer */}
                  {reportInsights.disclaimer && (
                    <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 flex items-start gap-3">
                      <span className="text-amber-600 text-lg">⚠️</span>
                      <p className="text-xs text-amber-800">{reportInsights.disclaimer}</p>
                    </div>
                  )}

                  {/* Data-Based Facts */}
                  {reportInsights.facts && reportInsights.facts.length > 0 && (
                    <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                      <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">Data-Based Facts</h4>
                      <ul className="space-y-2">
                        {reportInsights.facts.map((fact: string, idx: number) => (
                          <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                            <span className="text-gray-400 mt-1">•</span>
                            {fact}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Key Findings */}
                  {reportInsights.key_findings && reportInsights.key_findings.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Key Findings</h4>
                      {reportInsights.key_findings.map((finding: any, idx: number) => (
                        <div key={idx} className={`rounded-xl p-4 border ${
                          finding.type === 'warning' ? 'bg-amber-50 border-amber-200' :
                          finding.type === 'info' ? 'bg-blue-50 border-blue-200' :
                          finding.type === 'success' ? 'bg-green-50 border-green-200' :
                          'bg-gray-50 border-gray-200'
                        }`}>
                          <div className="flex items-start gap-3">
                            <span className="text-xl">{finding.icon || '📊'}</span>
                            <div>
                              <p className="font-semibold text-gray-800">{finding.title}</p>
                              {finding.description && (
                                <p className="text-sm text-gray-600 mt-1">{finding.description}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Analysis Sections - Collapsible */}
                  {reportInsights.analysis && (
                    <div className="space-y-3">
                      {/* Anomalies */}
                      {reportInsights.analysis.anomalies && reportInsights.analysis.anomalies.length > 0 && (
                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                          <button 
                            onClick={() => setInsightsSections(prev => ({...prev, anomalies: !prev.anomalies}))}
                            className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                          >
                            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                              <span className="text-amber-500">⚠️</span> Anomalies
                            </h4>
                            {insightsSections.anomalies ? (
                              <ChevronUp size={18} className="text-gray-400" />
                            ) : (
                              <ChevronDown size={18} className="text-gray-400" />
                            )}
                          </button>
                          {insightsSections.anomalies && (
                            <div className="px-4 pb-4">
                              <ul className="space-y-2">
                                {reportInsights.analysis.anomalies.map((item: string, idx: number) => (
                                  <li key={idx} className="text-sm text-gray-600">{item}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Industry Context */}
                      {reportInsights.analysis.context && reportInsights.analysis.context.length > 0 && (
                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                          <button 
                            onClick={() => setInsightsSections(prev => ({...prev, context: !prev.context}))}
                            className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                          >
                            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                              <span className="text-blue-500">📊</span> Industry Context
                            </h4>
                            {insightsSections.context ? (
                              <ChevronUp size={18} className="text-gray-400" />
                            ) : (
                              <ChevronDown size={18} className="text-gray-400" />
                            )}
                          </button>
                          {insightsSections.context && (
                            <div className="px-4 pb-4">
                              <ul className="space-y-2">
                                {reportInsights.analysis.context.map((item: string, idx: number) => (
                                  <li key={idx} className="text-sm text-gray-600">{item}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Risks */}
                      {reportInsights.analysis.risks && reportInsights.analysis.risks.length > 0 && (
                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                          <button 
                            onClick={() => setInsightsSections(prev => ({...prev, risks: !prev.risks}))}
                            className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                          >
                            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                              <span className="text-red-500">🔴</span> Potential Risks
                            </h4>
                            {insightsSections.risks ? (
                              <ChevronUp size={18} className="text-gray-400" />
                            ) : (
                              <ChevronDown size={18} className="text-gray-400" />
                            )}
                          </button>
                          {insightsSections.risks && (
                            <div className="px-4 pb-4">
                              <ul className="space-y-2">
                                {reportInsights.analysis.risks.map((item: string, idx: number) => (
                                  <li key={idx} className="text-sm text-gray-600">{item}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Recommendations */}
                  {reportInsights.recommendations && reportInsights.recommendations.length > 0 && (
                    <div className="bg-gradient-to-br from-violet-50 to-violet-100 rounded-xl p-5 border border-violet-200">
                      <h4 className="text-sm font-semibold text-violet-800 mb-4 uppercase tracking-wide">Recommendations</h4>
                      <ul className="space-y-3">
                        {reportInsights.recommendations.map((rec: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-3">
                            <span className="text-violet-600 mt-0.5">✔</span>
                            <span className="text-sm text-violet-800">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <Sparkles size={24} className="text-gray-400" />
                  </div>
                  <p className="text-gray-500 font-medium">No insights available</p>
                  <p className="text-gray-400 text-sm mt-1">Click "AI Insights" to generate analysis</p>
                </div>
              )}

              <div className="mt-6 pt-4 border-t border-violet-100">
                <button
                  onClick={() => setShowInsightsModal(false)}
                  className="w-full px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface FileQueueItem {
  file: File;
  status: 'uploading' | 'processing' | 'complete' | 'error';
  progress: number;
  error?: string;
}

function QueueItem({ item }: { item: FileQueueItem; key?: React.Key }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4"
    >
      <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 flex-shrink-0">
        {item.status === 'complete' ? <ShieldCheck className="text-emerald-600" size={20} /> : <Plus size={20} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-gray-900 truncate">{item.file.name}</p>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1 bg-gray-100 rounded-full overflow-hidden">
            <motion.div 
              className={cn(
                "h-full transition-all duration-500",
                item.status === 'error' ? "bg-red-500" : "bg-emerald-500"
              )}
              initial={{ width: 0 }}
              animate={{ width: `${item.progress}%` }}
            />
          </div>
          <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">
            {item.status}
          </span>
        </div>
        {item.error && (
          <p className="mt-2 text-[9px] text-red-500 font-medium leading-tight">{item.error}</p>
        )}
      </div>
    </motion.div>
  );
}

interface ReportCardProps {
  report: CBAMReportRecord;
  onDownload: (reportId: string, reportData: CBAMReportRecord) => void;
  onViewDetails: (report: CBAMReportRecord) => void;
  downloadingReportId: string | null;
  key?: React.Key;
}

function ReportCard({ report, onDownload, onViewDetails, downloadingReportId }: ReportCardProps) {
  const statusColors = {
    draft: 'bg-gray-100 text-gray-600',
    verified: 'bg-blue-100 text-blue-700',
    submitted: 'bg-amber-100 text-amber-700',
    accepted: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-red-100 text-red-700'
  };

  const formatColors = {
    transitional: 'bg-emerald-100 text-emerald-700',
    final: 'bg-blue-100 text-blue-700'
  };

  const rp = (report.json_report as any)?.reporting_period || {};
  const quarter = rp?.quarter;
  const year = rp?.year;
  const quarterLabel = quarter && year ? `${quarter} ${year}` : null;
  const isAnnual = !quarter;

  return (
    <div 
      onClick={() => onViewDetails(report)}
      className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between hover:shadow-md transition-all cursor-pointer hover:border-emerald-300"
    >
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
          <FileText size={24} />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            {isAnnual && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-100 text-indigo-700">
                Annual
              </span>
            )}
            {quarterLabel && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-100 text-purple-700">
                {quarterLabel}
              </span>
            )}
            <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase", formatColors[report.reporting_format])}>
              {report.reporting_format}
            </span>
            <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase", statusColors[report.status])}>
              {report.status}
            </span>
          </div>
          <p className="text-sm font-semibold text-gray-900">
            <span className="text-gray-900">Total: </span>
            {report.emissions_total.toLocaleString(undefined, { maximumFractionDigits: 2 })} tCO₂e
            <span className="text-gray-400"> | </span>
            <span className="font-medium text-gray-600">{(report.emissions_per_tonne).toLocaleString(undefined, { maximumFractionDigits: 2 })} tCO₂e/tne</span>
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            {format(new Date(report.created_at), 'MMM d, yyyy')} • Quality: {report.data_quality}
          </p>
        </div>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onDownload(report.id, report); }}
        className="p-3 bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors text-white shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        title="Download Excel"
        disabled={downloadingReportId === report.id}
      >
        {downloadingReportId === report.id ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Download size={18} />
        )}
      </button>
    </div>
  );
}