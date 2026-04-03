import React from 'react';
import { 
  X, 
  Calendar, 
  FileText, 
  ExternalLink, 
  Zap, 
  ShieldCheck, 
  MapPin, 
  Clock, 
  Scale, 
  BookOpen,
  ArrowRight,
  Download,
  Info,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { useAudit } from '../hooks/useAudit';
import { AuditResult } from '../types';
import { FilePreview } from './FilePreview';
import { cn } from '../lib/utils';

interface AuditDetailModalProps {
  audit: AuditResult | null;
  onClose: () => void;
}

export function AuditDetailModal({ audit, onClose }: AuditDetailModalProps) {
  const { downloadReport } = useAudit();
  const [viewMode, setViewMode] = React.useState<'original' | 'processed'>('original');
  const [isDownloading, setIsDownloading] = React.useState(false);

  if (!audit) return null;

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDownloading(true);
    try {
      await downloadReport(audit.id);
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const currentUrl = viewMode === 'original' ? audit.raw_file_path : (audit.audited_file_url || audit.raw_file_path);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-5xl max-h-[90vh] bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-6 sm:p-8 border-b border-gray-100 flex justify-between items-start bg-white sticky top-0 z-10">
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 flex-shrink-0">
                <FileText size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-black text-gray-900 tracking-tight">
                    {audit.issuer_name || audit.file_name}
                  </h2>
                  <div className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
                    Verified
                  </div>
                </div>
                <p className="text-sm text-gray-400 font-medium flex items-center gap-2">
                  <Calendar size={14} />
                  {format(new Date(audit.created_at), 'MMMM d, yyyy')}
                  <span className="w-1 h-1 bg-gray-300 rounded-full" />
                  {audit.file_name}
                </p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-900"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-8">
            <div className="grid lg:grid-cols-2 gap-10">
              {/* Left Column: Preview & Spatial */}
              <div className="space-y-8">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                      <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                        <ShieldCheck size={16} className="text-emerald-600" />
                        Document Evidence
                      </h3>
                      <div className="flex bg-gray-100 p-1 rounded-xl">
                        <button
                          onClick={() => setViewMode('original')}
                          className={cn(
                            "px-3 py-1 text-[10px] font-bold rounded-lg transition-all",
                            viewMode === 'original' ? "bg-white text-emerald-600 shadow-sm" : "text-gray-400 hover:text-gray-600"
                          )}
                        >
                          Original
                        </button>
                        {audit.audited_file_url && (
                          <button
                            onClick={() => setViewMode('processed')}
                            className={cn(
                              "px-3 py-1 text-[10px] font-bold rounded-lg transition-all",
                              viewMode === 'processed' ? "bg-white text-emerald-600 shadow-sm" : "text-gray-400 hover:text-gray-600"
                            )}
                          >
                            Processed
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <a 
                        href={audit.raw_file_path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-400 text-[10px] font-bold flex items-center gap-1 hover:text-emerald-600 transition-colors"
                      >
                        Raw <ExternalLink size={10} />
                      </a>
                      {audit.audited_file_url && (
                        <a 
                          href={audit.audited_file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-600 text-[10px] font-bold flex items-center gap-1 hover:underline"
                        >
                          Processed <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                  
                  <div className="aspect-video bg-gray-50 rounded-[2rem] border border-gray-100 overflow-hidden relative group shadow-inner">
                    <FilePreview 
                      url={currentUrl} 
                      fileName={audit.file_name} 
                      mode="full"
                      showOverlay={false}
                    />
                    {viewMode === 'original' && audit.bounding_box && audit.bounding_box.length === 4 && (
                      <div 
                        className="absolute border-2 border-emerald-500 bg-emerald-500/10 shadow-[0_0_0_2px_rgba(16,185,129,0.2)] pointer-events-none z-10"
                        style={{
                          top: `${audit.bounding_box[0] / 10}%`,
                          left: `${audit.bounding_box[1] / 10}%`,
                          height: `${(audit.bounding_box[2] - audit.bounding_box[0]) / 10}%`,
                          width: `${(audit.bounding_box[3] - audit.bounding_box[1]) / 10}%`,
                        }}
                      >
                        <div className="absolute -top-5 left-0 bg-emerald-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-t-md whitespace-nowrap">
                          {audit.metric_label || 'Primary Metric'}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {audit.spatial_reasoning && (
                  <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <ArrowRight size={14} className="text-emerald-600" />
                      Spatial Reasoning
                    </h4>
                    <p className="text-xs text-gray-600 leading-relaxed italic">
                      "{audit.spatial_reasoning}"
                    </p>
                  </div>
                )}

                {audit.audit_notes && (
                  <div className="bg-amber-50/50 p-6 rounded-3xl border border-amber-100">
                    <h4 className="text-xs font-bold text-amber-800 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Scale size={14} />
                      Audit Flags & Notes
                    </h4>
                    <p className="text-xs text-amber-900/70 leading-relaxed">
                      {audit.audit_notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column: Data & Regulatory */}
              <div className="space-y-8">
                {/* Primary Metric Card */}
                <div className="bg-emerald-600 rounded-[2rem] p-8 text-white shadow-xl shadow-emerald-100 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Zap size={120} />
                  </div>
                  <div className="relative z-10">
                    <p className="text-xs font-bold uppercase tracking-widest opacity-80 mb-2">Calculated Emissions</p>
                    <div className="flex items-baseline gap-2 mb-6">
                      <span className="text-5xl font-black">{audit.emissions_tco2e?.toFixed(3) || '0.000'}</span>
                      <span className="text-xl font-bold opacity-80">tCO2e</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-6 pt-6 border-t border-white/20">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-1">Activity Data</p>
                        <p className="text-lg font-bold">
                          {audit.metric_value} <span className="text-xs opacity-80">{audit.metric_unit}</span>
                        </p>
                        <p className="text-[10px] opacity-60 italic">{audit.metric_label}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-1">CN Code</p>
                        <p className="text-lg font-bold">{audit.cn_code || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Regulatory Mapping */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <BookOpen size={16} className="text-emerald-600" />
                    Regulatory Mapping
                  </h3>
                  <div className="bg-white rounded-3xl border border-gray-100 p-6 space-y-4">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Legal Reference</p>
                      <p className="text-sm font-bold text-gray-900 leading-tight">
                        {audit.legal_reference || 'N/A'}
                      </p>
                    </div>
                    {audit.factor_justification && (
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Factor Justification</p>
                        <p className="text-xs text-gray-600 leading-relaxed">
                          {audit.factor_justification}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Entity & Timeline */}
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <MapPin size={16} className="text-emerald-600" />
                      Entity
                    </h3>
                    <div className="bg-white rounded-3xl border border-gray-100 p-6 space-y-3">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Installation</p>
                        <p className="text-xs font-bold text-gray-900">{audit.installation_name || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">ID / Account</p>
                        <p className="text-xs font-bold text-gray-900">{audit.id_number || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <Clock size={16} className="text-emerald-600" />
                      Timeline
                    </h3>
                    <div className="bg-white rounded-3xl border border-gray-100 p-6 space-y-3">
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Period</p>
                        <p className="text-xs font-bold text-gray-900">
                          {audit.start_date ? format(new Date(audit.start_date), 'MMM d') : 'N/A'} - {audit.end_date ? format(new Date(audit.end_date), 'MMM d, yyyy') : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Statement Date</p>
                        <p className="text-xs font-bold text-gray-900">
                          {audit.statement_date ? format(new Date(audit.statement_date), 'MMM d, yyyy') : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 sm:p-8 border-t border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              <Info size={14} />
              Audit ID: {audit.id}
            </div>
            <div className="flex gap-4 w-full sm:w-auto">
              <button 
                onClick={handleDownload}
                disabled={isDownloading}
                className="flex-1 sm:flex-none px-8 py-3 bg-white text-gray-700 border border-gray-200 rounded-2xl font-bold hover:bg-gray-50 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isDownloading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                Download Report
              </button>
              <button className="flex-1 sm:flex-none px-8 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2">
                <ShieldCheck size={18} />
                Export Certificate
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
