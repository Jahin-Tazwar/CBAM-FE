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
  ArrowDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDropzone } from 'react-dropzone';
import { useProjects } from '../hooks/useProjects';
import { useEnergyData } from '../hooks/useEnergyData';
import { useCBAMReports } from '../hooks/useCBAMReports';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { CBAMReportRecord } from '../lib/api';

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, loading: projectsLoading } = useProjects();
  const { energyRecords, loading: energyLoading, uploadBill, isProcessing: uploadProcessing, result, setResult, uploadedFiles, toggleRecord, toggleFileRecords: toggleFileRecordsAction } = useEnergyData(id);
  const { reports, loading: reportsLoading, validation, validate, generateReport, downloadExcel, generateQuarterlyReports } = useCBAMReports(id || '');
  const [queue, setQueue] = useState<FileQueueItem[]>([]);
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

  useEffect(() => {
    if (showReports && id) {
      validate();
    }
  }, [showReports, id]);

  const project = projects.find(p => p.id === id);

  const onDrop = useCallback((acceptedFiles: File[], fileRejections: any[]) => {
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

    newItems.forEach(async (item) => {
      try {
        setQueue(current => current.map(q => 
          q.file === item.file ? { ...q, status: 'processing', progress: 30 } : q
        ));
        
        await uploadBill(item.file);
        
        setQueue(current => current.map(q => 
          q.file === item.file ? { ...q, status: 'complete', progress: 100 } : q
        ));
      } catch (err) {
        setQueue(current => current.map(q => 
          q.file === item.file ? { 
            ...q, 
            status: 'error', 
            error: err instanceof Error ? err.message : 'Failed'
          } : q
        ));
      }
    });
  }, [id, uploadBill]);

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
        <button onClick={() => navigate('/')} className="mt-4 text-emerald-600 hover:underline">Return to Dashboard</button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => navigate('/')}
            className="p-3 hover:bg-gray-100 rounded-2xl transition-colors text-gray-400 hover:text-gray-900"
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-4xl font-black text-gray-900 tracking-tight">{project.factory_name}</h1>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase tracking-widest">
                {project.reporting_year}
              </span>
            </div>
            <p className="text-gray-500 font-medium flex items-center gap-2">
              <MapPin size={16} /> {project.factory_address}, {project.factory_country}
            </p>
          </div>
        </div>
      </div>

      {/* Project Info Cards */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
            <Package size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Product</p>
            <p className="text-lg font-black text-gray-900">{project.product_name}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
            <Zap size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">CN Code</p>
            <p className="text-lg font-black text-gray-900">{project.cn_code}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600">
            <TrendingUp size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Production</p>
            <p className="text-lg font-black text-gray-900">{project.production_volume} <span className="text-xs font-bold text-gray-400">tonnes</span></p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600">
            <Building2 size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Importer</p>
            <p className="text-lg font-black text-gray-900">{project.importer_name || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* CBAM Reports Section */}
      <section className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-[2.5rem] p-8 text-white shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center">
              <FileText size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold">CBAM Reports</h2>
              <p className="text-sm text-gray-400">Generate EU-compliant CBAM reports</p>
            </div>
          </div>
          <button
            onClick={() => setShowReports(!showReports)}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-medium transition-colors"
          >
            {showReports ? 'Hide Reports' : 'Show Reports'}
          </button>
        </div>

          <AnimatePresence mode="wait">
          {showReports && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-6"
            >
              {/* Data Year Status */}
              {validation && (
                <div className="bg-white/5 rounded-2xl p-4 border border-amber-500/30">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle size={16} className="text-amber-400" />
                    <span className="text-sm font-medium text-amber-400">Data Year Status</span>
                  </div>
                  <div className="text-xs text-gray-300 space-y-2">
                    <p>Project reporting year: <span className="font-bold text-white">{validation.reporting_year}</span></p>
                    {validation.data_summary && (
                      <p>Total records in DB: <span className="font-bold text-white">{validation.data_summary.total_records}</span></p>
                    )}
                    {validation.data_summary?.years_found && validation.data_summary.years_found.length > 0 && (
                      <p>Data found for years: <span className="font-bold text-white">{validation.data_summary.years_found.join(', ')}</span></p>
                    )}
                    {validation.other_years_found && validation.other_years_found.length > 0 && (
                      <div className="mt-2 p-2 bg-amber-500/10 rounded-lg">
                        <p className="text-amber-400 font-medium mb-1">⚠️ Data from other years:</p>
                        {validation.other_years_found.map((item) => (
                          <p key={item.year} className="text-amber-300">
                            {item.year}: {item.record_count} records ({item.months.join(', ')})
                          </p>
                        ))}
                        <p className="mt-2 text-amber-200">
                          These records will NOT be included in the report for {validation.reporting_year}.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Data Quality */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-white/5 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {validation?.quality === 'high' ? (
                        <CheckCircle2 size={16} className="text-emerald-400" />
                      ) : validation?.quality === 'medium' ? (
                        <AlertTriangle size={16} className="text-amber-400" />
                      ) : validation?.quality === 'low' ? (
                        <XCircle size={16} className="text-red-400" />
                      ) : (
                        <AlertCircle size={16} className="text-gray-400" />
                      )}
                      <span className="text-sm font-medium">Data Quality</span>
                    </div>
                    {validation && (
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-xs font-bold",
                        validation.quality === 'high' ? 'bg-emerald-500/20 text-emerald-400' :
                        validation.quality === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                        'bg-red-500/20 text-red-400'
                      )}>
                        {validation.quality.toUpperCase()}
                      </span>
                    )}
                  </div>
                  {validation && (
                    <div className="text-xs text-gray-400 space-y-1">
                      <p>Completeness: {(validation.completeness * 100).toFixed(0)}%</p>
                      <p>Missing months: {validation.missing_months.length}</p>
                      {validation.warnings.length > 0 && (
                        <p className="text-amber-400">{validation.warnings.length} warnings</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white/5 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FileText size={16} className="text-blue-400" />
                      <span className="text-sm font-medium">Energy Records</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400">
                      {energyRecords.length} records
                    </span>
                  </div>
                  {energyRecords.length > 0 && (
                    <div className="text-xs text-gray-400 space-y-1">
                      {(() => {
                        const byType = energyRecords.reduce((acc, r) => {
                          acc[r.energy_type] = (acc[r.energy_type] || 0) + 1;
                          return acc;
                        }, {} as Record<string, number>);
                        return Object.entries(byType).map(([type, count]) => (
                          <p key={type}>{type.replace('_', ' ')}: {count}</p>
                        ));
                      })()}
                    </div>
                  )}
                </div>
              </div>

              {/* Generate Report */}
              <div className="bg-white/5 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-medium">Generate CBAM Report</h3>
                    <p className="text-xs text-gray-400">Create a new CBAM report for EU submission</p>
                  </div>
                </div>

                {generateError && (
                  <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-xl text-xs text-red-300">
                    {generateError}
                  </div>
                )}

                {generateSuccess && (
                  <div className="mb-4 p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 size={14} />
                    Report generated successfully!
                  </div>
                )}

                <div className="flex gap-3 flex-wrap">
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
                    className="flex-1 min-w-[200px] px-4 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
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
                    className="flex-1 min-w-[200px] px-4 py-3 bg-purple-500 hover:bg-purple-600 disabled:opacity-50 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Calendar size={16} />}
                    Generate Quarterly Reports
                  </button>
                </div>
              </div>

              {/* Reports List */}
              {reports.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-gray-300">Generated Reports</h3>
                  {reports.map((report) => (
                    <ReportCard key={report.id} report={report} onDownload={downloadExcel} />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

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
                  className="mt-3 text-xs text-yellow-600 hover:text-yellow-800 font-medium"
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
                className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50/50 to-white rounded-2xl border border-emerald-100 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all"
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
                      <div key={file.source_file} className="bg-white rounded-xl p-3.5 border border-gray-100 shadow-sm hover:border-emerald-200 hover:shadow-md transition-all group">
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
                              "text-xs font-medium px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap border",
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
                    className="px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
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
                    className="px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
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
                    className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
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
                    const energyTypeColors: Record<string, string> = {
                      electricity: 'bg-yellow-100 text-yellow-700',
                      natural_gas: 'bg-orange-100 text-orange-700',
                      diesel: 'bg-red-100 text-red-700',
                      coal: 'bg-gray-100 text-gray-700',
                      lpg: 'bg-purple-100 text-purple-700',
                      steam: 'bg-blue-100 text-blue-700',
                      fuel_oil: 'bg-amber-100 text-amber-700'
                    };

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
                            <tr key={record.id} className={cn(
                              "transition-colors",
                              isActive ? "hover:bg-gray-50/50" : "opacity-60"
                            )}>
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
                                  onClick={() => setConfirmToggleRecord({ record })}
                                  className={cn(
                                    "p-1.5 rounded-lg transition-colors",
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
                        className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 transition-colors"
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
                              "w-8 h-8 text-xs font-medium rounded-lg transition-colors",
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
                        className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 transition-colors"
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
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl text-sm font-medium"
                >
                  Cancel
                </button>
                <button 
                  onClick={async () => {
                    await toggleFileRecordsAction(confirmToggle.file);
                    setConfirmToggle(null);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium"
                >
                  Confirm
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
                            onClick={() => setConfirmToggle({ file: file.source_file, count: file.record_count })}
                            className={cn(
                              "text-xs font-medium px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap border",
                              file.active_count > 0
                                ? "text-red-500/70 hover:text-red-600 bg-red-50/50 hover:bg-red-100 border-red-200/30 hover:border-red-200"
                                : "text-emerald-500/70 hover:text-emerald-600 bg-emerald-50/50 hover:bg-emerald-100 border-emerald-200/30 hover:border-emerald-200"
                            )}
                          >
                            {file.active_count > 0 ? 'Disable' : 'Enable'}
                          </button>
                <button 
                  onClick={async () => {
                    await toggleRecord(confirmToggleRecord.record.id);
                    setConfirmToggleRecord(null);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium"
                >
                  Confirm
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
  key?: React.Key;
}

function ReportCard({ report, onDownload }: ReportCardProps) {
  const statusColors = {
    draft: 'bg-gray-500/20 text-gray-300',
    verified: 'bg-blue-500/20 text-blue-300',
    submitted: 'bg-amber-500/20 text-amber-300',
    accepted: 'bg-emerald-500/20 text-emerald-300',
    rejected: 'bg-red-500/20 text-red-300'
  };

  const formatColors = {
    transitional: 'bg-emerald-500/20 text-emerald-300',
    final: 'bg-blue-500/20 text-blue-300'
  };

  const rp = (report.json_report as any)?.reporting_period || {};
  const quarter = rp?.quarter;
  const year = rp?.year;
  const quarterLabel = quarter && year ? `${quarter} ${year}` : null;

  return (
    <div className="bg-white/5 rounded-xl p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
          <FileText size={20} />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            {quarterLabel && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-500/20 text-purple-300">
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
          <p className="text-sm text-gray-300">
            {report.emissions_total.toFixed(2)} tCO2e | {(report.emissions_per_tonne).toFixed(4)} tCO2e/tne
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {format(new Date(report.created_at), 'MMM d, yyyy')} | Quality: {report.data_quality}
          </p>
        </div>
      </div>
      <button
        onClick={() => onDownload(report.id, report)}
        className="p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-white"
        title="Download Excel"
      >
        <Download size={18} />
      </button>
    </div>
  );
}