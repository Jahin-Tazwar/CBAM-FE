import React from 'react';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { ProjectForm } from './ProjectForm';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (projectId: string) => void;
}

export function CreateProjectModal({ isOpen, onClose, onSuccess }: CreateProjectModalProps) {
  if (!isOpen) return null;

  return (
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
        className="relative w-full max-w-2xl"
      >
        <div className="absolute top-6 right-6 z-10">
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-900"
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="bg-white rounded-[2.5rem] overflow-hidden">
          <div className="p-8 border-b border-gray-100">
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Create New Project</h2>
            <p className="text-sm text-gray-500 font-medium">Set up your factory and product details for CBAM reporting.</p>
          </div>
          <ProjectForm onSuccess={onSuccess} onCancel={onClose} />
        </div>
      </motion.div>
    </div>
  );
}
