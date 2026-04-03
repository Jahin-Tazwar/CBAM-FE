import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ProjectForm } from '../components/ProjectForm';
import { Factory, Info } from 'lucide-react';

export function NewAudit() {
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <header className="flex items-center gap-6">
        <div className="w-16 h-16 bg-emerald-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-emerald-100">
          <Factory size={32} />
        </div>
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Create New Project</h1>
          <p className="text-gray-500 mt-1 font-medium">Define your factory and product details to start auditing.</p>
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <ProjectForm 
            onSuccess={(id) => navigate(`/dashboard/project/${id}`)} 
            onCancel={() => navigate('/dashboard')}
          />
        </div>

        <div className="space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Info size={20} className="text-emerald-600" /> Why a Project?
            </h3>
            <p className="text-sm text-gray-500 leading-relaxed space-y-4">
              CBAM reporting requires specific data about the production facility and the goods being imported. 
              <br /><br />
              By creating a project, you establish a consistent baseline for all audits related to this specific factory and product line.
            </p>
          </div>

          <div className="bg-emerald-600 rounded-[2.5rem] p-8 text-white shadow-xl shadow-emerald-100">
            <h3 className="text-lg font-bold mb-2">Need help?</h3>
            <p className="text-sm opacity-80 mb-6 leading-relaxed">Our experts can help you identify the correct CN codes and production routes for your facility.</p>
            <button className="w-full py-3 bg-white text-emerald-600 rounded-2xl font-bold hover:bg-emerald-50 transition-all">
              Contact Support
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
