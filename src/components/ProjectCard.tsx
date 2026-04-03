import React from 'react';
import { Factory, Package, Calendar, ArrowRight, MapPin, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { Project } from '../types';
import { cn } from '../lib/utils';

interface ProjectCardProps {
  key?: React.Key;
  project: Project;
  onClick: () => void;
}

export function ProjectCard({ project, onClick }: ProjectCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4, shadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)' }}
      onClick={onClick}
      className="bg-white rounded-[2rem] border border-gray-100 p-6 cursor-pointer transition-all group relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
        <Factory size={80} />
      </div>
      
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
            <Factory size={24} />
          </div>
          <div className="px-3 py-1 rounded-full bg-gray-50 text-gray-400 text-[10px] font-bold uppercase tracking-widest">
            {project.reporting_year}
          </div>
        </div>

        <h3 className="text-xl font-black text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors">
          {project.factory_name}
        </h3>
        <p className="text-xs text-gray-400 font-medium flex items-center gap-1 mb-6">
          <MapPin size={12} /> {project.factory_country}
        </p>

        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-gray-400 shadow-sm">
              <Package size={16} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Product</p>
              <p className="text-xs font-bold text-gray-900">{project.product_name}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-emerald-600 shadow-sm">
              <Zap size={16} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">CN Code</p>
              <p className="text-xs font-bold text-gray-900">{project.cn_code}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-50 flex justify-between items-center">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            {project.production_route} • {project.production_volume}t
          </span>
          <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center group-hover:bg-emerald-600 transition-colors">
            <ArrowRight size={16} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
