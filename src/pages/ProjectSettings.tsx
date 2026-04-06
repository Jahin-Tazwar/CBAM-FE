import { useState, useEffect, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';
import { Save, CheckCircle2, AlertCircle, AlertTriangle, Trash2, Globe, Calendar, Package, Hash, Scale, FileText } from 'lucide-react';

const ENERGY_TYPES = [
  { value: 'electricity', label: 'Electricity' },
  { value: 'natural_gas', label: 'Natural Gas' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'coal', label: 'Coal' },
  { value: 'lpg', label: 'LPG' },
  { value: 'steam', label: 'Steam' },
  { value: 'fuel_oil', label: 'Fuel Oil' },
];

const COUNTRIES = [
  'Bangladesh', 'China', 'India', 'Turkey', 'Russia', 'Vietnam',
  'Indonesia', 'Thailand', 'Egypt', 'Morocco', 'Algeria', 'Tunisia',
  'Pakistan', 'Sri Lanka', 'Myanmar', 'Cambodia', 'Philippines',
  'Malaysia', 'South Korea', 'Japan', 'Germany', 'Italy', 'Spain',
  'France', 'United Kingdom', 'United States', 'Brazil', 'Mexico',
];

export function ProjectSettings() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [factoryName, setFactoryName] = useState('');
  const [country, setCountry] = useState('');
  const [reportingYear, setReportingYear] = useState(new Date().getFullYear());
  const [productName, setProductName] = useState('');
  const [cnCode, setCnCode] = useState('');
  const [productionVolume, setProductionVolume] = useState('');
  const [energyTypes, setEnergyTypes] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchProject = async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        setError('Failed to load project settings.');
        return;
      }

      setFactoryName(data.factory_name || '');
      setCountry(data.factory_country || '');
      setReportingYear(data.reporting_year || new Date().getFullYear());
      setProductName(data.product_name || '');
      setCnCode(data.cn_code || '');
      setProductionVolume(data.production_volume?.toString() || '');
      setEnergyTypes(data.energy_types || []);
      setDescription(data.description || '');
      setIsLoading(false);
    };

    fetchProject();
  }, [id]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    // Basic inline validations before persisting
    if (!factoryName?.trim()) {
      setError('Factory Name is required.');
      return;
    }
    if (!country) {
      setError('Country is required.');
      return;
    }
    const yr = Number(reportingYear);
    if (!yr || isNaN(yr) || yr < 2023 || yr > 2030) {
      setError('Reporting Year must be between 2023 and 2030.');
      return;
    }
    if (!productName?.trim()) {
      setError('Product Name is required.');
      return;
    }
    if (!cnCode?.trim()) {
      setError('CN Code is required.');
      return;
    }

    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const { error } = await supabase
        .from('projects')
        .update({
          factory_name: factoryName,
          factory_country: country,
          reporting_year: reportingYear,
          product_name: productName,
          cn_code: cnCode,
          production_volume: productionVolume ? parseFloat(productionVolume) : null,
          energy_types: energyTypes,
          description: description,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;
      setSuccess('Project settings updated successfully.');
    } catch (err: any) {
      setError(err.message || 'Failed to update project settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!id) return;
    setIsDeleting(true);

    try {
      // Delete related energy data first
      await supabase.from('energy_data').delete().eq('project_id', id);
      // Delete related reports
      await supabase.from('cbam_reports').delete().eq('project_id', id);
      // Delete the project
      const { error } = await supabase.from('projects').delete().eq('id', id);
      if (error) throw error;

      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to delete project.');
      setIsDeleting(false);
    }
  };

  const toggleEnergyType = (type: string) => {
    setEnergyTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Project Settings</h1>
        <p className="text-gray-500 mt-1">Configure your CBAM reporting entity details.</p>
      </div>

      {success && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700">
          <CheckCircle2 size={20} />
          <p className="text-sm font-medium">{success}</p>
        </motion.div>
      )}

      {error && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <AlertCircle size={20} />
          <p className="text-sm font-medium">{error}</p>
        </motion.div>
      )}

      {/* Core Settings */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
        <h2 className="text-lg font-bold text-gray-900">Core Settings</h2>

        {/* Factory Name */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Factory Name</label>
          <div className="relative">
            <Globe size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={factoryName}
              onChange={e => setFactoryName(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              placeholder="Factory or installation name"
            />
          </div>
        </div>

        {/* Country */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Country</label>
          <select
            value={country}
            onChange={e => setCountry(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
          >
            <option value="">Select country</option>
            {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Reporting Year */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Reporting Year</label>
          <div className="relative">
            <Calendar size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="number"
              value={reportingYear}
              onChange={e => setReportingYear(parseInt(e.target.value) || 2024)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              min={2023}
              max={2030}
            />
          </div>
        </div>

        {/* Product Name */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Product Name</label>
          <div className="relative">
            <Package size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={productName}
              onChange={e => setProductName(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              placeholder="e.g., Steel billets, Cement, Fertilizers"
            />
          </div>
        </div>

        {/* CN Code */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">CN Code</label>
          <div className="relative">
            <Hash size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={cnCode}
              onChange={e => setCnCode(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              placeholder="e.g., 7206 10 00"
            />
          </div>
        </div>

        {/* Production Volume */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Production Volume (tonnes)</label>
          <div className="relative">
            <Scale size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="number"
              value={productionVolume}
              onChange={e => setProductionVolume(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              placeholder="Annual production volume"
              min={0}
              step={0.01}
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Description (Optional)</label>
          <div className="relative">
            <FileText size={18} className="absolute left-3 top-3 text-gray-400" />
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
              rows={3}
              placeholder="Additional notes about this project..."
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50"
        >
          <Save size={18} />
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {/* Energy Types */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
        <h2 className="text-lg font-bold text-gray-900">Energy Types</h2>
        <p className="text-sm text-gray-500">Select which energy types are used in this project.</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {ENERGY_TYPES.map(type => (
            <button
              key={type.value}
              type="button"
              onClick={() => toggleEnergyType(type.value)}
              className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                energyTypes.includes(type.value)
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center gap-3">
          <AlertTriangle size={20} className="text-red-500" />
          <h2 className="text-lg font-bold text-red-600">Danger Zone</h2>
        </div>
        <p className="text-sm text-gray-500">
          Deleting this project will permanently remove all associated energy data, reports, and files. This action cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => setShowDeleteConfirm(true)}
          className="flex items-center gap-2 px-6 py-2.5 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors"
        >
          <Trash2 size={18} />
          Delete Project
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-2xl p-6 max-w-md w-full"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                <AlertTriangle size={20} className="text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Delete Project</h3>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete "<span className="font-medium">{factoryName}</span>"? This will permanently remove all energy data, reports, and files. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-xl text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProject}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Project'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
