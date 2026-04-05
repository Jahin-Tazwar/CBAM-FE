import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ChevronDown, CheckCircle2, XCircle, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { format } from 'date-fns';
import { useProjects } from '../hooks/useProjects';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface EnergyRecord {
  id: string;
  project_id: string;
  energy_type: string;
  metric_value: number;
  metric_unit: string;
  period_month: string;
  source_file: string;
  source_file_url?: string;
  extraction_confidence?: number;
  confidence_score?: number;
  extraction_method?: string;
  cleaning_status?: string;
  is_active: boolean;
  created_at: string;
}

export function History() {
  const { projects, loading: projectsLoading } = useProjects();
  const [records, setRecords] = useState<EnergyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<'date' | 'value' | 'type'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    if (projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects]);

  useEffect(() => {
    if (!selectedProjectId) return;
    const fetchRecords = async () => {
      setLoading(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const response = await fetch(`${API_BASE_URL}/energy/${selectedProjectId}`, {
          headers: { 'Authorization': `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }
        });
        if (response.ok) {
          const data = await response.json();
          setRecords(data.records || []);
        }
      } catch (e) {
        console.error('Error fetching audit records:', e);
      }
      setLoading(false);
    };
    fetchRecords();
  }, [selectedProjectId]);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  const filteredRecords = useMemo(() => {
    let filtered = records;
    if (filterType !== 'all') filtered = filtered.filter(r => r.energy_type === filterType);
    if (filterStatus === 'active') filtered = filtered.filter(r => r.is_active !== false);
    else if (filterStatus === 'disabled') filtered = filtered.filter(r => r.is_active === false);
    if (searchTerm) filtered = filtered.filter(r => r.source_file.toLowerCase().includes(searchTerm.toLowerCase()));
    filtered.sort((a, b) => {
      if (sortField === 'date') {
        const dateA = a.created_at || '';
        const dateB = b.created_at || '';
        return sortDir === 'desc' ? dateB.localeCompare(dateA) : dateA.localeCompare(dateB);
      } else if (sortField === 'value') {
        return sortDir === 'desc' ? (b.metric_value || 0) - (a.metric_value || 0) : (a.metric_value || 0) - (b.metric_value || 0);
      } else if (sortField === 'type') {
        return sortDir === 'desc' ? (b.energy_type || '').localeCompare(a.energy_type || '') : (a.energy_type || '').localeCompare(b.energy_type || '');
      }
      return 0;
    });
    return filtered;
  }, [records, filterType, filterStatus, searchTerm, sortField, sortDir]);

  const totalPages = Math.ceil(filteredRecords.length / pageSize);
  const paginatedRecords = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const energyTypeColors: Record<string, string> = {
    electricity: 'bg-yellow-100 text-yellow-700',
    natural_gas: 'bg-orange-100 text-orange-700',
    diesel: 'bg-red-100 text-red-700',
    coal: 'bg-gray-100 text-gray-700',
    lpg: 'bg-purple-100 text-purple-700',
    steam: 'bg-blue-100 text-blue-700',
    fuel_oil: 'bg-amber-100 text-amber-700'
  };

  if (projectsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Audit History</h1>
          <p className="text-gray-500 mt-1">Review extraction records for your projects.</p>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowProjectDropdown(!showProjectDropdown)}
            className="flex items-center gap-3 px-4 py-2.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            <div className="text-right">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Project</p>
              <p className="text-sm font-semibold text-gray-900">{selectedProject?.factory_name || 'Select Project'}</p>
            </div>
            <ChevronDown size={16} className="text-gray-400" />
          </button>
          <AnimatePresence>
            {showProjectDropdown && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute right-0 top-full mt-2 w-72 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden"
              >
                {projects.map(project => (
                  <button
                    key={project.id}
                    onClick={() => { setSelectedProjectId(project.id); setShowProjectDropdown(false); setCurrentPage(1); }}
                    className={cn(
                      "w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0",
                      selectedProjectId === project.id && "bg-emerald-50"
                    )}
                  >
                    <p className="text-sm font-semibold text-gray-900">{project.factory_name}</p>
                    <p className="text-xs text-gray-500">{project.factory_country} • {project.reporting_year}</p>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : records.length > 0 ? (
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
                  if (sortField === 'date') setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
                  else { setSortField('date'); setSortDir('desc'); }
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
              >
                {sortField === 'date' ? (sortDir === 'desc' ? <ArrowDown size={14} /> : <ArrowUp size={14} />) : <ArrowUpDown size={14} />}
                Date
              </button>
            </div>
          </div>

          {/* Table */}
          <table className="w-full text-sm table-fixed">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[22%]">Source File</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[14%]">Energy Type</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[14%]">Value</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[10%]">Confidence</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[14%]">Method</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[10%]">Status</th>
                <th className="text-left px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest w-[16%]">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {paginatedRecords.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">No records match your filters</td></tr>
              ) : paginatedRecords.map(record => (
                <tr key={record.id} className={cn("transition-colors", record.is_active !== false ? "hover:bg-gray-50/50" : "opacity-60")}>
                  <td className="px-4 py-3"><p className="text-sm font-medium truncate">{record.source_file}</p></td>
                  <td className="px-4 py-3">
                    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase", energyTypeColors[record.energy_type] || 'bg-gray-100 text-gray-600')}>
                      {record.energy_type?.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3"><p className="text-sm font-bold">{record.metric_value?.toLocaleString()} <span className="text-xs font-medium text-gray-400">{record.metric_unit}</span></p></td>
                  <td className="px-4 py-3"><p className="text-sm font-medium">{((record.extraction_confidence || record.confidence_score || 0.8) * 100).toFixed(0)}%</p></td>
                  <td className="px-4 py-3"><p className="text-xs text-gray-600 capitalize">{record.extraction_method || 'ai_extraction'}</p></td>
                  <td className="px-4 py-3">
                    {record.is_active !== false ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 size={12} /> Active</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-400"><XCircle size={12} /> Disabled</span>
                    )}
                  </td>
                  <td className="px-4 py-3"><p className="text-xs text-gray-500">{record.created_at ? format(new Date(record.created_at), 'MMM d, yyyy HH:mm') : 'N/A'}</p></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100 bg-gray-50/50">
              <p className="text-xs text-gray-500">Showing {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, filteredRecords.length)} of {filteredRecords.length}</p>
              <div className="flex items-center gap-1">
                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 transition-colors">Previous</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let page: number;
                  if (totalPages <= 5) page = i + 1;
                  else if (currentPage <= 3) page = i + 1;
                  else if (currentPage >= totalPages - 2) page = totalPages - 4 + i;
                  else page = currentPage - 2 + i;
                  return (
                    <button key={page} onClick={() => setCurrentPage(page)} className={cn("w-8 h-8 text-xs font-medium rounded-lg transition-colors", currentPage === page ? "bg-emerald-100 text-emerald-700" : "text-gray-600 hover:bg-gray-100")}>{page}</button>
                  );
                })}
                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 transition-colors">Next</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-[2.5rem] border border-gray-100 border-dashed p-20 text-center">
          <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 mx-auto mb-4">
            <Search size={32} />
          </div>
          <h4 className="text-lg font-bold text-gray-900">No audit records found</h4>
          <p className="text-gray-500 text-sm mt-1">Upload energy bills to see extraction records here.</p>
        </div>
      )}
    </div>
  );
}
