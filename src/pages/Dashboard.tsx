import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  TrendingUp, 
  ShieldCheck, 
  Clock, 
  ArrowRight,
  LayoutGrid,
  List as ListIcon,
  Factory,
  Zap,
  Loader2,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAudit } from '../hooks/useAudit';
import { useProjects } from '../hooks/useProjects';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { AuditDetailModal } from '../components/AuditDetailModal';
import { CreateProjectModal } from '../components/CreateProjectModal';
import { ProjectCard } from '../components/ProjectCard';
import { AuditCard } from '../components/AuditCard';
import { useNavigate } from 'react-router-dom';
import { AuditResult } from '../types';
import { supabase } from '../lib/supabase';

export function Dashboard() {
  const navigate = useNavigate();
  const { projects, loading: projectsLoading } = useProjects();
  const { audits, loading: auditsLoading } = useAudit();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<AuditResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [reportCount, setReportCount] = useState(0);
  const [totalEmissions, setTotalEmissions] = useState(0);

  const filteredProjects = useMemo(() => {
    return projects.filter(p => 
      p.factory_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.product_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [projects, searchQuery]);

  const stats = useMemo(() => {
    const totalEmissions = audits.reduce((acc, curr) => acc + (curr.emissions_tco2e || 0), 0);
    const verifiedCount = audits.filter(a => a.status === 'complete').length;
    return {
      totalEmissions: totalEmissions.toFixed(2),
      verifiedCount,
      activeProjects: projects.length
    };
  }, [audits, projects]);

  useEffect(() => {
    async function fetchReportStats() {
      const { data: reports } = await supabase
        .from('cbam_reports')
        .select('emissions_total')
        .limit(100);
      
      if (reports) {
        setReportCount(reports.length);
        const total = reports.reduce((acc, r) => acc + (r.emissions_total || 0), 0);
        setTotalEmissions(total);
      }
    }
    fetchReportStats();
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">
      {/* Header & Stats */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Carbon Dashboard</h1>
          <p className="text-gray-500 mt-1 font-medium">Manage your factory projects and CBAM audits.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white px-6 py-3 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
              <TrendingUp size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Emissions</p>
              <p className="text-lg font-black text-gray-900">{totalEmissions.toFixed(2)} <span className="text-xs font-bold text-gray-400">tCO2e</span></p>
            </div>
          </div>
          <div className="bg-white px-6 py-3 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Verified Audits</p>
              <p className="text-lg font-black text-gray-900">{stats.verifiedCount}</p>
            </div>
          </div>
          <div className="bg-white px-6 py-3 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
              <FileText size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">CBAM Reports</p>
              <p className="text-lg font-black text-gray-900">{reportCount}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Actions */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="md:col-span-3">
          <div className="bg-white p-4 rounded-[2.5rem] border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                placeholder="Search projects, factories, or products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
              />
            </div>
            <button className="p-3 bg-gray-50 text-gray-400 rounded-2xl hover:text-gray-900 transition-colors">
              <Filter size={20} />
            </button>
            <div className="w-px h-8 bg-gray-100 mx-2" />
            <button 
              onClick={() => setIsCreateModalOpen(true)}
              className="px-8 py-3 bg-gray-900 text-white rounded-2xl font-bold hover:bg-emerald-600 transition-all flex items-center gap-2 shadow-lg shadow-gray-100"
            >
              <Plus size={20} />
              New Project
            </button>
          </div>
        </div>
        <div className="bg-emerald-600 rounded-[2.5rem] p-6 text-white shadow-xl shadow-emerald-100 flex items-center justify-between group cursor-pointer overflow-hidden relative">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <Zap size={60} />
          </div>
          <div className="relative z-10">
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-80 mb-1">Active Projects</p>
            <p className="text-3xl font-black">{stats.activeProjects}</p>
          </div>
          <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center group-hover:bg-white group-hover:text-emerald-600 transition-all relative z-10">
            <ArrowRight size={20} />
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-3">
            <Factory className="text-emerald-600" size={24} />
            Your Projects
          </h2>
          <div className="flex gap-2">
            <button className="p-2 bg-white border border-gray-100 rounded-xl text-emerald-600 shadow-sm"><LayoutGrid size={18} /></button>
            <button className="p-2 bg-white border border-gray-100 rounded-xl text-gray-400"><ListIcon size={18} /></button>
          </div>
        </div>

        {projectsLoading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[3rem] border border-gray-100 border-dashed">
            <Loader2 className="animate-spin text-emerald-600 mb-4" size={40} />
            <p className="text-gray-500 font-medium">Loading your projects...</p>
          </div>
        ) : filteredProjects.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProjects.map(project => (
              <ProjectCard 
                key={project.id} 
                project={project} 
                onClick={() => navigate(`/dashboard/project/${project.id}`)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[3rem] border border-gray-100 border-dashed p-20 text-center">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 mx-auto mb-6">
              <Factory size={40} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">No projects found</h3>
            <p className="text-gray-500 max-w-xs mx-auto mb-8">Create your first project to start auditing your factory emissions.</p>
            <button 
              onClick={() => setIsCreateModalOpen(true)}
              className="px-8 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
            >
              Create Project
            </button>
          </div>
        )}
      </section>

      {/* Recent Audits */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-3">
            <Clock className="text-emerald-600" size={24} />
            Recent Audits
          </h2>
          <button 
            onClick={() => navigate('/dashboard/history')}
            className="text-sm font-bold text-emerald-600 hover:underline"
          >
            View All History
          </button>
        </div>

        {auditsLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-emerald-600" size={32} />
          </div>
        ) : audits.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-6">
            {audits.slice(0, 4).map(audit => (
              <AuditCard key={audit.id} audit={audit} onClick={() => setSelectedAudit(audit)} />
            ))}
          </div>
        ) : (
          <div className="bg-gray-50 rounded-[2rem] p-12 text-center border border-gray-100">
            <p className="text-gray-400 font-medium">No audits processed yet.</p>
          </div>
        )}
      </section>

      <CreateProjectModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={(id) => navigate(`/dashboard/project/${id}`)}
      />

      <AuditDetailModal 
        audit={selectedAudit} 
        onClose={() => setSelectedAudit(null)} 
      />
    </div>
  );
}
