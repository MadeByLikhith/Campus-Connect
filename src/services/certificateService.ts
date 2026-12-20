import { ProfileCertificate } from '../types';
import { supabase, isSupabaseConfigured, broadcastRealtimeEvent } from '../lib/supabase';

const LOCAL_STORAGE_KEY_PREFIX = 'campus_connect_certificates_';

function getLocalCertificates(userId: string): ProfileCertificate[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_STORAGE_KEY_PREFIX}${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalCertificates(userId: string, list: ProfileCertificate[]): void {
  try {
    localStorage.setItem(`${LOCAL_STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(list));
  } catch (err) {
    console.warn('Could not save certificates to localStorage:', err);
  }
}

export const certificateService = {
  /**
   * Fetch all certificates for a user from Supabase (with resilient fallback)
   */
  async getCertificates(userId: string): Promise<ProfileCertificate[]> {
    if (!userId) return [];

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('profile_certificates')
          .select('*')
          .eq('user_id', userId)
          .order('certificate_date', { ascending: false });

        if (!error && data) {
          saveLocalCertificates(userId, data as ProfileCertificate[]);
          return data as ProfileCertificate[];
        }

        // If table not found in Supabase yet, fallback gracefully to cached local
        if (error && (error.code === 'PGRST205' || error.message?.includes('not find the table'))) {
          console.warn('profile_certificates table not found in Supabase yet. Using local cache. Please run certificates_setup.sql.');
          return getLocalCertificates(userId);
        }
      } catch (err) {
        console.warn('Error fetching certificates from Supabase:', err);
      }
    }

    return getLocalCertificates(userId);
  },

  /**
   * Upload certificate image to Supabase Storage bucket ('certificates')
   */
  async uploadCertificateImage(file: File, userId: string): Promise<string> {
    if (!file) throw new Error('Please select a certificate image.');

    // Validate mime type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Certificate image must be JPG, PNG or WEBP format.');
    }

    // Validate file size (max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      throw new Error('Certificate image is too large. Maximum size allowed is 5MB.');
    }

    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filePath = `${userId}/${Date.now()}_${cleanFileName}`;

    if (isSupabaseConfigured) {
      try {
        const { error: uploadError } = await supabase.storage
          .from('certificates')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true,
          });

        if (!uploadError) {
          const { data } = supabase.storage
            .from('certificates')
            .getPublicUrl(filePath);

          if (data?.publicUrl) {
            return data.publicUrl;
          }
        } else {
          console.warn('Storage upload error, falling back to data URL:', uploadError);
        }
      } catch (err) {
        console.warn('Supabase storage not accessible, falling back to data URL:', err);
      }
    }

    // Resilient fallback to Data URL so user is never blocked
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  },

  /**
   * Add a new certificate to Supabase
   */
  async addCertificate(
    certificate: Omit<ProfileCertificate, 'id' | 'created_at' | 'updated_at'>
  ): Promise<ProfileCertificate> {
    if (!certificate.title?.trim()) {
      throw new Error('Certificate title is required.');
    }
    if (!certificate.image_path) {
      throw new Error('Please upload a certificate image.');
    }

    const now = new Date().toISOString();
    const newRecord: ProfileCertificate = {
      id: crypto.randomUUID ? crypto.randomUUID() : `cert_${Date.now()}`,
      user_id: certificate.user_id,
      title: certificate.title.trim(),
      issuer: certificate.issuer?.trim() || '',
      category: certificate.category || 'Technical',
      certificate_date: certificate.certificate_date || now.split('T')[0],
      description: certificate.description?.trim() || '',
      image_path: certificate.image_path,
      created_at: now,
      updated_at: now,
    };

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('profile_certificates')
          .insert({
            user_id: certificate.user_id,
            title: certificate.title.trim(),
            issuer: certificate.issuer?.trim() || null,
            category: certificate.category || 'Technical',
            certificate_date: certificate.certificate_date || null,
            description: certificate.description?.trim() || null,
            image_path: certificate.image_path,
            created_at: now,
            updated_at: now,
          })
          .select()
          .single();

        if (!error && data) {
          const result = data as ProfileCertificate;
          const cached = getLocalCertificates(certificate.user_id);
          saveLocalCertificates(certificate.user_id, [result, ...cached]);
          broadcastRealtimeEvent('certificate_added', result);
          return result;
        }

        if (error && (error.code === 'PGRST205' || error.message?.includes('not find the table'))) {
          console.warn('profile_certificates table pending in Supabase. Storing in local cache.');
        } else if (error) {
          throw error;
        }
      } catch (err: any) {
        if (!err.message?.includes('not find the table') && err.code !== 'PGRST205') {
          console.error('Error inserting certificate into Supabase:', err);
          throw new Error(err.message || 'Failed to save certificate.');
        }
      }
    }

    // Save locally if Supabase table is not yet created
    const cached = getLocalCertificates(certificate.user_id);
    const updatedList = [newRecord, ...cached];
    saveLocalCertificates(certificate.user_id, updatedList);
    broadcastRealtimeEvent('certificate_added', newRecord);
    return newRecord;
  },

  /**
   * Update existing certificate
   */
  async updateCertificate(
    id: string,
    updates: Partial<ProfileCertificate>,
    userId: string
  ): Promise<ProfileCertificate> {
    const now = new Date().toISOString();

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('profile_certificates')
          .update({
            ...updates,
            updated_at: now,
          })
          .eq('id', id)
          .eq('user_id', userId)
          .select()
          .single();

        if (!error && data) {
          const result = data as ProfileCertificate;
          const cached = getLocalCertificates(userId);
          const updated = cached.map(c => (c.id === id ? result : c));
          saveLocalCertificates(userId, updated);
          broadcastRealtimeEvent('certificate_updated', result);
          return result;
        }
      } catch (err) {
        console.warn('Error updating certificate in Supabase, using local fallback:', err);
      }
    }

    const cached = getLocalCertificates(userId);
    const target = cached.find(c => c.id === id);
    if (!target) throw new Error('Certificate not found.');

    const updatedCert: ProfileCertificate = {
      ...target,
      ...updates,
      updated_at: now,
    };

    saveLocalCertificates(
      userId,
      cached.map(c => (c.id === id ? updatedCert : c))
    );
    broadcastRealtimeEvent('certificate_updated', updatedCert);
    return updatedCert;
  },

  /**
   * Delete certificate from Supabase and Storage
   */
  async deleteCertificate(id: string, imagePath: string, userId: string): Promise<boolean> {
    if (isSupabaseConfigured) {
      try {
        // 1. Delete from database
        await supabase
          .from('profile_certificates')
          .delete()
          .eq('id', id)
          .eq('user_id', userId);

        // 2. If image is stored in Supabase storage, remove it
        if (imagePath && imagePath.includes('/certificates/')) {
          const parts = imagePath.split('/certificates/');
          if (parts[1]) {
            const storagePath = decodeURIComponent(parts[1].split('?')[0]);
            await supabase.storage.from('certificates').remove([storagePath]);
          }
        }
      } catch (err) {
        console.warn('Error deleting certificate from Supabase:', err);
      }
    }

    // Update local cache
    const cached = getLocalCertificates(userId);
    const filtered = cached.filter(c => c.id !== id);
    saveLocalCertificates(userId, filtered);
    broadcastRealtimeEvent('certificate_deleted', { id, userId });
    return true;
  },
};
