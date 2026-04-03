import React, { useState, useCallback, useEffect } from 'react';
import { Upload, File, X, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { FilePreview } from './FilePreview';

interface FileUploaderProps {
  onUpload: (file: File) => void;
  isUploading: boolean;
  progress: number;
}

export function FileUploader({ onUpload, isUploading, progress }: FileUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [file]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      const extension = droppedFile.name.split('.').pop()?.toLowerCase();
      const allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'csv', 'xlsx', 'xls'];
      
      if (extension && allowedExtensions.includes(extension)) {
        setFile(droppedFile);
        onUpload(droppedFile);
      } else {
        console.warn('File type not supported:', droppedFile.name);
      }
    }
  }, [onUpload]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      onUpload(selectedFile);
    }
  };

  return (
    <div className="w-full">
      <div
        className={cn(
          "relative border-2 border-dashed rounded-3xl p-12 transition-all duration-300 flex flex-col items-center justify-center text-center",
          dragActive ? "border-emerald-500 bg-emerald-50/50 scale-[1.01]" : "border-gray-200 bg-white hover:border-emerald-300 hover:bg-gray-50/50",
          isUploading && "pointer-events-none opacity-60"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleChange}
          accept=".pdf,.jpg,.jpeg,.png,.csv,.xlsx,.xls,application/pdf,image/png,image/jpeg,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        />
        
        <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mb-6 shadow-inner shadow-emerald-100">
          <Upload size={32} />
        </div>
        
        <h3 className="text-xl font-bold text-gray-900 mb-2">Upload your audit document</h3>
        <p className="text-gray-500 max-w-xs mb-8">
          Drag and drop your utility bills, logistics invoices, or factory logs. Supports PDF, PNG, JPG, CSV, Excel.
        </p>
        
        <div className="flex items-center gap-4 text-sm font-semibold text-gray-400">
          <span className="flex items-center gap-1"><CheckCircle2 size={14} /> Secure GCS Upload</span>
          <span className="flex items-center gap-1"><CheckCircle2 size={14} /> AI Processing</span>
        </div>
      </div>

      <AnimatePresence>
        {file && previewUrl && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mt-6 bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gray-50 rounded-xl overflow-hidden flex items-center justify-center text-gray-400 border border-gray-100">
                <FilePreview 
                  url={previewUrl} 
                  fileName={file.name} 
                  showOverlay={false}
                  mode="card"
                />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 truncate max-w-[200px]">{file.name}</p>
                <p className="text-xs text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            </div>

            {isUploading ? (
              <div className="flex items-center gap-4">
                <div className="w-32 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    className="bg-emerald-500 h-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-emerald-600">{progress}%</span>
                <Loader2 size={18} className="animate-spin text-emerald-600" />
              </div>
            ) : (
              <button 
                onClick={() => setFile(null)}
                className="text-gray-400 hover:text-red-500 transition-colors"
              >
                <X size={20} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
