import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { loadOfflineDB } from '../lib/offlineStore';
import { College, Skill, Interest } from '../types';

let cachedColleges: College[] | null = null;
let cachedSkills: Skill[] | null = null;
let cachedInterests: Interest[] | null = null;

export const collegeService = {
  /**
   * Fetch all colleges from Supabase
   */
  async getColleges(): Promise<College[]> {
    if (cachedColleges && cachedColleges.length > 0) {
      return cachedColleges;
    }

    try {
      if (isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('colleges')
          .select('*')
          .order('name', { ascending: true });

        if (error) throw error;
        if (data && data.length > 0) {
          cachedColleges = data;
          return data;
        }
      }
    } catch (err) {
      console.error('Error fetching colleges from Supabase:', err);
    }

    if (!isSupabaseConfigured) {
      cachedColleges = loadOfflineDB().colleges;
      return cachedColleges;
    }

    return cachedColleges || [];
  },

  /**
   * Fetch college by ID
   */
  async getCollegeById(id: string): Promise<College | null> {
    const colleges = await this.getColleges();
    return colleges.find(c => c.id === id) || null;
  },

  /**
   * Fetch all predefined skills from Supabase
   */
  async getSkills(): Promise<Skill[]> {
    if (cachedSkills && cachedSkills.length > 0) {
      return cachedSkills;
    }

    try {
      if (isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('skills')
          .select('*')
          .order('name', { ascending: true });

        if (error) throw error;
        if (data && data.length > 0) {
          cachedSkills = data;
          return data;
        }
      }
    } catch (err) {
      console.error('Error fetching skills from Supabase:', err);
    }

    if (!isSupabaseConfigured) {
      cachedSkills = loadOfflineDB().skills;
      return cachedSkills;
    }

    return cachedSkills || [];
  },

  /**
   * Fetch all predefined interests from Supabase
   */
  async getInterests(): Promise<Interest[]> {
    if (cachedInterests && cachedInterests.length > 0) {
      return cachedInterests;
    }

    try {
      if (isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('interests')
          .select('*')
          .order('name', { ascending: true });

        if (error) throw error;
        if (data && data.length > 0) {
          cachedInterests = data;
          return data;
        }
      }
    } catch (err) {
      console.error('Error fetching interests from Supabase:', err);
    }

    if (!isSupabaseConfigured) {
      cachedInterests = loadOfflineDB().interests;
      return cachedInterests;
    }

    return cachedInterests || [];
  }
};
