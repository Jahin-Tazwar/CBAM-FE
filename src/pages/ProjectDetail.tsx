import React, { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Factory, 
  Package, 
  Calendar, 
  Plus, 
  ShieldCheck, 
  Clock, 
  Download,
  Loader2,
  AlertCircle,
  Info,
  MapPin,
  Zap,
  TrendingUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDropzone } from 'react-dropzone';
import { useAudit } from '../hooks/useAudit';
import { useProjects } from '../hooks/useProjects';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { AuditDetailModal } from '../components/AuditDetailModal';
import { AuditCard } from '../components/AuditCard';
import { AuditResult } from '../types';

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, loading: projectsLoading } = useProjects();
  const { audits, loading: auditsLoading, processFile, downloadReport } = useAudit(id);
  const [queue, setQueue] = useState<FileQueueItem[]>([]);
  const [selectedAudit, setSelectedAudit] = useState<AuditResult | null>(null);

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

    // Process each accepted file
    newItems.forEach(async (item) => {
      try {
        await processFile(item.file, (status) => {
          setQueue(current => current.map(q => 
            q.file === item.file ? { ...q, status, progress: status === 'complete' ? 100 : status === 'analyzing' ? 60 : 30 } : q
          ));
        });
      } catch (err) {
        setQueue(current => current.map(q => 
          q.file === item.file ? { 
            ...q, 
            status: 'error', 
            error: err instanceof Error ? err.message : 'Failed',
            duplicateUrl: (err as any).duplicateUrl
          } : q
        ));
      }
    });
  }, [id, processFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/octet-stream': ['.xlsx', '.xls', '.csv']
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
      <div className="grid md:grid-cols-3 gap-6">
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
      </div>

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
                  <h3 className="text-lg font-bold text-gray-900">Upload Audit Files</h3>
                  <p className="text-xs text-gray-500 mt-1 font-medium">PDF, PNG, JPG, CSV, Excel</p>
                </div>
              </div>
            </div>
          </section>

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
        </div>

        {/* Right: Audits List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Project Audits</h2>
            <div className="px-4 py-1.5 bg-gray-100 rounded-full text-[10px] font-bold text-gray-500 uppercase tracking-widest">
              {audits.length} Total
            </div>
          </div>

          {auditsLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="animate-spin text-emerald-600" size={32} />
            </div>
          ) : audits.length > 0 ? (
            <div className="grid gap-4">
              {audits.map(audit => (
                <AuditCard 
                  key={audit.id} 
                  audit={audit} 
                  onClick={() => setSelectedAudit(audit)} 
                  onDownload={downloadReport}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-[2.5rem] border border-gray-100 border-dashed p-20 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 mx-auto mb-4">
                <Clock size={32} />
              </div>
              <h4 className="text-lg font-bold text-gray-900">No audits yet</h4>
              <p className="text-gray-500 text-sm mt-1">Upload your first document for this project.</p>
            </div>
          )}
        </div>
      </div>

      <AuditDetailModal 
        audit={selectedAudit} 
        onClose={() => setSelectedAudit(null)} 
      />
    </div>
  );
}

interface FileQueueItem {
  file: File;
  status: AuditResult['status'];
  progress: number;
  error?: string;
  duplicateUrl?: string;
}

function QueueItem({ item, key }: { item: FileQueueItem; key?: React.Key }) {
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
          <div className="mt-2 space-y-1">
            <p className="text-[9px] text-red-500 font-medium leading-tight">{item.error}</p>
            {item.duplicateUrl && (
              <a 
                href={item.duplicateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 hover:underline"
              >
                View existing file <ArrowLeft className="rotate-180" size={8} />
              </a>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
