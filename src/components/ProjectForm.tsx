import React, { useState } from 'react';
import { Factory, Package, Calendar, ArrowRight, ArrowLeft, Loader2, Sparkles, CheckCircle2, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useProjects } from '../hooks/useProjects';
import { GoogleGenAI, Type } from "@google/genai";

interface ProjectFormProps {
  onSuccess: (projectId: string) => void;
  onCancel?: () => void;
}

type Step = 'factory' | 'importer' | 'product' | 'period';

export function ProjectForm({ onSuccess, onCancel }: ProjectFormProps) {
  const { createProject } = useProjects();
  const [step, setStep] = useState<Step>('factory');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const [formData, setFormData] = useState({
    factory_name: '',
    factory_address: '',
    factory_country: 'Bangladesh',
    installation_name: '',
    importer_name: '',
    importer_country: 'Germany',
    importer_eori_number: '',
    product_name: '',
    cn_code: '',
    production_volume: '',
    production_route: '',
    reporting_year: new Date().getFullYear().toString()
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSuggestCNCode = async () => {
    if (!formData.product_name) return;
    setIsSuggesting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Suggest the most likely 8-digit CN Code (Combined Nomenclature) for the product: "${formData.product_name}". Return only the code.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              code: { type: Type.STRING }
            },
            required: ["code"]
          }
        }
      });
      
      const result = JSON.parse(response.text);
      if (result.code) {
        setFormData(prev => ({ ...prev, cn_code: result.code }));
      }
    } catch (err) {
      console.error('AI Suggestion failed:', err);
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const project = await createProject({
        factory_name: formData.factory_name,
        factory_address: formData.factory_address,
        factory_country: formData.factory_country,
        installation_name: formData.installation_name || undefined,
        importer_name: formData.importer_name,
        importer_country: formData.importer_country,
        importer_eori_number: formData.importer_eori_number || undefined,
        product_name: formData.product_name,
        cn_code: formData.cn_code,
        production_volume: parseFloat(formData.production_volume),
        production_route: formData.production_route,
        reporting_year: parseInt(formData.reporting_year)
      });
      onSuccess(project.id);
    } catch (err) {
      console.error('Failed to create project:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps: { id: Step; title: string; icon: React.ReactNode }[] = [
    { id: 'factory', title: 'Factory Info', icon: <Factory size={18} /> },
    { id: 'importer', title: 'Importer Info', icon: <Building2 size={18} /> },
    { id: 'product', title: 'Product Info', icon: <Package size={18} /> },
    { id: 'period', title: 'Reporting Period', icon: <Calendar size={18} /> }
  ];

  return (
    <div className="bg-white rounded-[2.5rem] shadow-xl overflow-hidden flex flex-col border border-gray-100">
      {/* Progress Bar */}
      <div className="px-8 pt-8">
        <div className="flex justify-between mb-8">
          {steps.map((s, i) => (
            <div key={s.id} className="flex flex-col items-center gap-2 flex-1 relative">
              <div 
                className={cn(
                  "w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-300 z-10",
                  step === s.id ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100" : 
                  steps.findIndex(x => x.id === step) > i ? "bg-emerald-100 text-emerald-600" : "bg-gray-100 text-gray-400"
                )}
              >
                {steps.findIndex(x => x.id === step) > i ? <CheckCircle2 size={20} /> : s.icon}
              </div>
              <span className={cn(
                "text-[10px] font-bold uppercase tracking-widest",
                step === s.id ? "text-emerald-600" : "text-gray-400"
              )}>
                {s.title}
              </span>
              {i < steps.length - 1 && (
                <div className="absolute top-5 left-[60%] w-[80%] h-[2px] bg-gray-100 -z-0">
                  <div 
                    className="h-full bg-emerald-600 transition-all duration-500" 
                    style={{ width: steps.findIndex(x => x.id === step) > i ? '100%' : '0%' }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Form Content */}
      <div className="px-8 pb-8 flex-1">
        <AnimatePresence mode="wait">
          {step === 'factory' && (
            <motion.div
              key="factory"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Factory Name</label>
                  <input
                    type="text"
                    name="factory_name"
                    value={formData.factory_name}
                    onChange={handleChange}
                    placeholder="e.g. Dhaka Steel Mills"
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Country</label>
                  <select
                    name="factory_country"
                    value={formData.factory_country}
                    onChange={handleChange}
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                  >
                    <option value="Bangladesh">Bangladesh</option>
                    <option value="India">India</option>
                    <option value="China">China</option>
                    <option value="Vietnam">Vietnam</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Factory Address</label>
                <input
                  type="text"
                  name="factory_address"
                  value={formData.factory_address}
                  onChange={handleChange}
                  placeholder="Full operational address"
                  className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Installation Name (Optional)</label>
                <input
                  type="text"
                  name="installation_name"
                  value={formData.installation_name}
                  onChange={handleChange}
                  placeholder="Specific production line or facility"
                  className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                />
              </div>
            </motion.div>
          )}

          {step === 'importer' && (
            <motion.div
              key="importer"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4">
                <p className="text-sm text-amber-800">
                  The EU Importer is the entity responsible for CBAM reporting under EU Regulation 2023/956.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">EU Importer Name</label>
                  <input
                    type="text"
                    name="importer_name"
                    value={formData.importer_name}
                    onChange={handleChange}
                    placeholder="e.g. ABC GmbH"
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Importer Country</label>
                  <select
                    name="importer_country"
                    value={formData.importer_country}
                    onChange={handleChange}
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                  >
                    <option value="Germany">Germany</option>
                    <option value="France">France</option>
                    <option value="Italy">Italy</option>
                    <option value="Spain">Spain</option>
                    <option value="Netherlands">Netherlands</option>
                    <option value="Poland">Poland</option>
                    <option value="Belgium">Belgium</option>
                    <option value="Austria">Austria</option>
                    <option value="Sweden">Sweden</option>
                    <option value="Denmark">Denmark</option>
                    <option value="Finland">Finland</option>
                    <option value="Other EU">Other EU Country</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">EORI Number (Optional)</label>
                <input
                  type="text"
                  name="importer_eori_number"
                  value={formData.importer_eori_number}
                  onChange={handleChange}
                  placeholder="e.g. DE123456789012345"
                  className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                />
              </div>
            </motion.div>
          )}

          {step === 'product' && (
            <motion.div
              key="product"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Product Name</label>
                  <input
                    type="text"
                    name="product_name"
                    value={formData.product_name}
                    onChange={handleChange}
                    placeholder="e.g. Steel Rebar"
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex justify-between">
                    CN Code
                    {formData.product_name && (
                      <button 
                        onClick={handleSuggestCNCode}
                        disabled={isSuggesting}
                        className="text-[10px] text-emerald-600 hover:underline flex items-center gap-1"
                      >
                        {isSuggesting ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />}
                        AI Suggest
                      </button>
                    )}
                  </label>
                  <input
                    type="text"
                    name="cn_code"
                    value={formData.cn_code}
                    onChange={handleChange}
                    placeholder="8-digit code"
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Production Volume (Tonnes)</label>
                  <input
                    type="number"
                    name="production_volume"
                    value={formData.production_volume}
                    onChange={handleChange}
                    placeholder="Annual volume"
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Production Route</label>
                  <select
                    name="production_route"
                    value={formData.production_route}
                    onChange={handleChange}
                    className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                  >
                    <option value="">Select Route</option>
                    <option value="EAF">Electric Arc Furnace (EAF)</option>
                    <option value="BF-BOF">Blast Furnace - Basic Oxygen Furnace (BF-BOF)</option>
                    <option value="DRI">Direct Reduced Iron (DRI)</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {step === 'period' && (
            <motion.div
              key="period"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Reporting Year</label>
                <select
                  name="reporting_year"
                  value={formData.reporting_year}
                  onChange={handleChange}
                  className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium"
                >
                  {[2023, 2024, 2025, 2026, 2027].map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="p-8 border-t border-gray-100 bg-gray-50/50 flex justify-between items-center">
        <button
          onClick={() => {
            if (step === 'importer') setStep('factory');
            if (step === 'product') setStep('importer');
            if (step === 'period') setStep('product');
            if (step === 'factory' && onCancel) onCancel();
          }}
          className={cn(
            "flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all",
            step === 'factory' && !onCancel ? "text-gray-300 cursor-not-allowed" : "text-gray-600 hover:bg-gray-100"
          )}
          disabled={step === 'factory' && !onCancel}
        >
          <ArrowLeft size={18} /> {step === 'factory' ? 'Cancel' : 'Back'}
        </button>
        
        {step === 'period' ? (
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !formData.factory_name || !formData.importer_name || !formData.product_name}
            className="flex items-center gap-2 px-8 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
            Create Project
          </button>
        ) : (
          <button
            onClick={() => {
              if (step === 'factory') setStep('importer');
              if (step === 'importer') setStep('product');
              if (step === 'product') setStep('period');
            }}
            className="flex items-center gap-2 px-8 py-3 bg-gray-900 text-white rounded-2xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-gray-100"
          >
            Next Step <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
