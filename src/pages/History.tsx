import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, Download, MoreHorizontal, FileText, CheckCircle2, Clock, AlertCircle, ExternalLink, Tag } from 'lucide-react';
import { format } from 'date-fns';
import { useAudit } from '../hooks/useAudit';
import { AuditResult } from '../types';
import { AuditDetailModal } from '../components/AuditDetailModal';
import { cn } from '../lib/utils';

export function History() {
  const { audits, downloadReport } = useAudit();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAudit, setSelectedAudit] = useState<AuditResult | null>(null);

  const filteredAudits = useMemo(() => {
    return audits.filter(audit => 
      audit.file_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (audit.issuer_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      audit.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [audits, searchTerm]);

  const handleExport = () => {
    const headers = ['ID', 'Date', 'File Name', 'Issuer', 'Metric Label', 'Value', 'Unit', 'Emissions (tCO2e)', 'CN Code'];
    const csvContent = [
      headers.join(','),
      ...filteredAudits.map(a => [
        a.id,
        format(new Date(a.created_at), 'yyyy-MM-dd'),
        `"${a.file_name}"`,
        `"${a.issuer_name || ''}"`,
        `"${a.metric_label || ''}"`,
        a.metric_value || 0,
        a.metric_unit || '',
        a.emissions_tco2e || 0,
        a.cn_code || ''
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `cbam_audit_history_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Audit History</h1>
          <p className="text-gray-500 mt-1">Review and manage all your past carbon audits.</p>
        </div>
        <button 
          onClick={handleExport}
          className="bg-emerald-600 text-white px-6 py-3 rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 font-bold flex items-center gap-2"
        >
          <Download size={18} /> Export CSV
        </button>
      </header>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Filters */}
        <div className="p-6 border-b border-gray-50 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search audits by name, issuer, or ID..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50">
              <Filter size={16} /> Filter
            </button>
            <select className="flex-1 sm:flex-none bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500">
              <option>All Types</option>
              <option>Utility</option>
              <option>Logistics</option>
              <option>Process</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Document</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Date</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Consumption</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest text-right">Emissions</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredAudits.map((audit, i) => {
                return (
                  <motion.tr 
                    key={audit.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => setSelectedAudit(audit)}
                    className="hover:bg-gray-50/50 transition-colors group cursor-pointer"
                  >
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                          <FileText size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{audit.issuer_name || audit.file_name}</p>
                          <div className="flex items-center gap-2">
                            <p className="text-[10px] text-gray-400 font-mono">ID: {audit.id.substring(0, 8)}...</p>
                            {audit.cn_code && (
                              <span className="flex items-center gap-0.5 text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1 rounded">
                                <Tag size={8} /> {audit.cn_code}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <p className="text-sm text-gray-600 font-medium">{format(new Date(audit.created_at), 'MMM d, yyyy')}</p>
                      <p className="text-[10px] text-gray-400">{format(new Date(audit.created_at), 'HH:mm')}</p>
                    </td>
                    <td className="px-6 py-5">
                      <p className="text-sm text-gray-900 font-bold">
                        {audit.metric_value || 0} <span className="text-[10px] text-gray-400 font-medium">{audit.metric_unit || 'units'}</span>
                      </p>
                      <p className="text-[10px] text-gray-400 italic">{audit.metric_label || 'Activity Data'}</p>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <p className="text-sm font-black text-emerald-600">{audit.emissions_tco2e?.toFixed(3) || '0.000'}</p>
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">tCO2e</p>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-emerald-500" />
                        <span className="text-xs font-bold text-emerald-600">Verified</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            downloadReport(audit.id);
                          }}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                          title="Download PDF Report"
                        >
                          <Download size={18} />
                        </button>
                        <button className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all">
                          <ExternalLink size={18} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
              {filteredAudits.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <Search size={32} strokeWidth={1.5} />
                      <p className="text-sm font-medium">No audit records found matching your search.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-6 bg-gray-50/30 border-t border-gray-50 flex items-center justify-between">
          <p className="text-xs text-gray-500 font-medium">Showing {filteredAudits.length} of {audits.length} audits</p>
          <div className="flex items-center gap-2">
            <button className="px-4 py-2 text-xs font-bold text-gray-400 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50" disabled>Previous</button>
            <button className="px-4 py-2 text-xs font-bold text-gray-400 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50" disabled>Next</button>
          </div>
        </div>
      </div>

      <AuditDetailModal 
        audit={selectedAudit} 
        onClose={() => setSelectedAudit(null)} 
      />
    </div>
  );
}
