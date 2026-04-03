import React, { useState, useEffect } from 'react';
import { FileText, FileSpreadsheet, File as FileIcon, ExternalLink, Eye, Download } from 'lucide-react';
import { cn } from '../lib/utils';

interface FilePreviewProps {
  url: string;
  fileName: string;
  className?: string;
  showOverlay?: boolean;
  mode?: 'card' | 'full';
}

export function FilePreview({ url, fileName, className, showOverlay = true, mode = 'card' }: FilePreviewProps) {
  const extension = fileName.split('.').pop()?.toLowerCase();
  const [csvData, setCsvData] = useState<string[][] | null>(null);
  const [loading, setLoading] = useState(false);
  
  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extension || '');
  const isPdf = extension === 'pdf';
  const isExcel = ['xlsx', 'xls'].includes(extension || '');
  const isCsv = extension === 'csv';

  useEffect(() => {
    if (isCsv && mode === 'full' && url) {
      setLoading(true);
      fetch(url)
        .then(res => res.text())
        .then(text => {
          const rows = text.split('\n').slice(0, 10).map(row => row.split(','));
          setCsvData(rows);
        })
        .catch(err => console.error('Failed to fetch CSV:', err))
        .finally(() => setLoading(false));
    }
  }, [isCsv, mode, url]);

  if (isImage) {
    return (
      <div className={cn("relative w-full h-full group overflow-hidden bg-gray-50", className)}>
        <img 
          src={url} 
          alt={fileName}
          className={cn(
            "w-full h-full transition-transform duration-500 group-hover:scale-105",
            mode === 'card' ? "object-cover" : "object-contain"
          )}
          referrerPolicy="no-referrer"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/document/400/225';
          }}
        />
        {showOverlay && (
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
            <a 
              href={url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition-all"
              title="Open Original"
            >
              <ExternalLink size={18} />
            </a>
          </div>
        )}
      </div>
    );
  }

  if (isPdf) {
    if (mode === 'full') {
      return (
        <div className={cn("w-full h-full bg-gray-100 relative", className)}>
          <iframe 
            src={`${url}#toolbar=0`} 
            className="w-full h-full border-none"
            title={fileName}
          />
          <div className="absolute top-4 right-4 flex gap-2">
            <a 
              href={url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-2 bg-white/90 backdrop-blur shadow-sm rounded-lg text-gray-600 hover:text-emerald-600 transition-all"
              title="Open in New Tab"
            >
              <ExternalLink size={16} />
            </a>
          </div>
        </div>
      );
    }
    return (
      <div className={cn("w-full h-full bg-gray-50 flex flex-col items-center justify-center p-6 text-center group relative", className)}>
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform">
          <FileText size={32} />
        </div>
        <p className="text-sm font-bold text-gray-900 truncate max-w-[80%]">{fileName}</p>
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">PDF Document</p>
        
        {showOverlay && (
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
            <a 
              href={url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="px-4 py-2 bg-white rounded-xl text-gray-900 text-xs font-bold flex items-center gap-2 hover:bg-gray-100 transition-all"
            >
              <Eye size={14} /> Preview PDF
            </a>
          </div>
        )}
      </div>
    );
  }

  if (isCsv && mode === 'full') {
    return (
      <div className={cn("w-full h-full bg-white overflow-auto p-4", className)}>
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          </div>
        ) : csvData ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="text-emerald-600" size={20} />
                <span className="text-sm font-bold text-gray-900">{fileName}</span>
              </div>
              <a href={url} download className="text-xs font-bold text-emerald-600 flex items-center gap-1 hover:underline">
                <Download size={14} /> Download Full CSV
              </a>
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50">
                  {csvData[0]?.map((cell, i) => (
                    <th key={i} className="border border-gray-100 p-2 font-bold text-gray-600">{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {csvData.slice(1).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="border border-gray-100 p-2 text-gray-500">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-[10px] text-gray-400 italic text-center">Showing first 10 rows</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <FileSpreadsheet size={48} className="mb-2 opacity-20" />
            <p className="text-sm font-medium">Could not load preview</p>
          </div>
        )}
      </div>
    );
  }

  if (isExcel || isCsv) {
    return (
      <div className={cn("w-full h-full bg-gray-50 flex flex-col items-center justify-center p-6 text-center group relative", className)}>
        <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform">
          <FileSpreadsheet size={32} />
        </div>
        <p className="text-sm font-bold text-gray-900 truncate max-w-[80%]">{fileName}</p>
        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">{isCsv ? 'CSV' : 'Excel'} Data</p>

        {showOverlay && (
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
            <a 
              href={url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="px-4 py-2 bg-white rounded-xl text-gray-900 text-xs font-bold flex items-center gap-2 hover:bg-gray-100 transition-all"
            >
              <ExternalLink size={14} /> Open Data
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("w-full h-full bg-gray-50 flex flex-col items-center justify-center p-6 text-center group relative", className)}>
      <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-2xl flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform">
        <FileIcon size={32} />
      </div>
      <p className="text-sm font-bold text-gray-900 truncate max-w-[80%]">{fileName}</p>
      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Document</p>
      
      {showOverlay && (
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
          <a 
            href={url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="p-2 bg-white rounded-full text-gray-900 hover:bg-gray-100 transition-all"
          >
            <ExternalLink size={18} />
          </a>
        </div>
      )}
    </div>
  );
}
