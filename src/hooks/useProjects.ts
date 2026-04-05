import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import { Project } from '../types';

let projectsCache: Project[] | null = null;

export function useProjects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>(projectsCache || []);
  const [loading, setLoading] = useState(!projectsCache);

  const fetchProjects = useCallback(async () => {
    if (!user) return;
    if (projectsCache && projectsCache.length > 0) {
      setProjects(projectsCache);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching projects:', error);
    } else {
      const projectsData = data || [];
      setProjects(projectsData);
      if (projectsData.length > 0) {
        (projectsCache as any) = projectsData;
      }
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const createProject = async (projectData: Omit<Project, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('projects')
      .insert([
        {
          ...projectData,
          user_id: user.id
        }
      ])
      .select()
      .single();

    if (error) throw error;
    
    setProjects(prev => [data, ...prev]);
    return data as Project;
  };

  const getProject = async (id: string) => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data as Project;
  };

  return {
    projects,
    loading,
    fetchProjects,
    createProject,
    getProject
  };
}
