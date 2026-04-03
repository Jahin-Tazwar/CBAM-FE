-- Create projects table
CREATE TABLE IF NOT EXISTS public.projects (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at timestamptz DEFAULT now(),
    
    -- Factory / Installation Info
    factory_name text NOT NULL,
    factory_address text NOT NULL,
    factory_country text NOT NULL DEFAULT 'Bangladesh',
    installation_name text,
    
    -- Product Info
    product_name text NOT NULL,
    cn_code text NOT NULL,
    production_volume float8 NOT NULL,
    production_route text NOT NULL,
    
    -- Reporting Period
    reporting_year integer NOT NULL
);

-- Update audits table with project_id
ALTER TABLE public.audits 
ADD COLUMN IF NOT EXISTS project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE;

-- Update audits table with new AI analyzer fields
ALTER TABLE public.audits 
ADD COLUMN IF NOT EXISTS document_category text,
ADD COLUMN IF NOT EXISTS document_type text,
ADD COLUMN IF NOT EXISTS cn_code text,
ADD COLUMN IF NOT EXISTS legal_reference text,
ADD COLUMN IF NOT EXISTS factor_justification text,
ADD COLUMN IF NOT EXISTS spatial_reasoning text,
ADD COLUMN IF NOT EXISTS issuer_name text,
ADD COLUMN IF NOT EXISTS installation_name text,
ADD COLUMN IF NOT EXISTS id_number text,
ADD COLUMN IF NOT EXISTS start_date date,
ADD COLUMN IF NOT EXISTS end_date date,
ADD COLUMN IF NOT EXISTS statement_date date,
ADD COLUMN IF NOT EXISTS metric_label text,
ADD COLUMN IF NOT EXISTS metric_value float8,
ADD COLUMN IF NOT EXISTS metric_unit text,
ADD COLUMN IF NOT EXISTS bounding_box jsonb,
ADD COLUMN IF NOT EXISTS audit_notes text;

-- Add RLS policies for projects
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own projects" 
ON public.projects FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own projects" 
ON public.projects FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own projects" 
ON public.projects FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own projects" 
ON public.projects FOR DELETE 
USING (auth.uid() = user_id);
