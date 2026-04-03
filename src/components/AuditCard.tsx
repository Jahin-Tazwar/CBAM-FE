import React from 'react';
import { Calendar, FileText, ExternalLink, Zap, Tag, Download } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { FilePreview } from './FilePreview';
import { AuditResult } from '../types';

interface AuditCardProps {
  key?: React.Key;
  audit: AuditResult;
  onClick?: (audit: AuditResult) => void;
  onDownload?: (auditId: string) => void;
}

export function AuditCard({ audit, onClick, onDownload }: AuditCardProps) {
  const displayTitle = audit.issuer_name || audit.file_name;
  const displayCategory = audit.cn_code ? `CN: ${audit.cn_code}` : 'Unclassified';
  const displayValue = audit.metric_value;
  const displayUnit = audit.metric_unit;

  return (
    <div 
      onClick={() => onClick?.(audit)}
      className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all group overflow-hidden cursor-pointer"
    >
      {/* Image Preview */}
      <div className="aspect-video w-full bg-gray-100 relative overflow-hidden">
        <FilePreview 
          url={audit.raw_file_path} 
          fileName={audit.file_name} 
          showOverlay={false}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
          <p className="text-white text-xs font-medium truncate">{audit.file_name}</p>
        </div>
      </div>

      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <FileText size={20} />
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className={cn(
              "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
              audit.status === 'complete' || !audit.status ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
            )}>
              {audit.status || 'Complete'}
            </div>
            <div className="flex items-center gap-1 text-[9px] font-bold text-gray-400 uppercase tracking-tighter">
              <Tag size={10} /> {displayCategory}
            </div>
          </div>
        </div>
        
        <h4 className="font-bold text-gray-900 mb-1 truncate">
          {displayTitle}
        </h4>
        
        <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
          <div className="flex items-center gap-1">
            <Calendar size={12} />
            {format(new Date(audit.created_at), 'MMM d, yyyy')}
          </div>
          {displayValue !== undefined && (
            <div className="flex items-center gap-1">
              <Zap size={12} />
              {displayValue} {displayUnit}
              {audit.metric_label && <span className="text-[9px] text-gray-300 italic ml-1">({audit.metric_label})</span>}
            </div>
          )}
        </div>

        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Emissions</p>
            <p className="text-xl font-black text-emerald-600">
              {audit.emissions_tco2e?.toFixed(2) || '0.00'} <span className="text-xs font-bold">tCO2e</span>
            </p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onDownload?.(audit.id);
              }}
              className="p-2 bg-gray-50 text-gray-400 rounded-xl hover:bg-emerald-50 hover:text-emerald-600 transition-all"
              title="Download Report"
            >
              <Download size={16} />
            </button>
            <div className="p-2 bg-gray-50 text-gray-400 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-all">
              <ExternalLink size={16} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
