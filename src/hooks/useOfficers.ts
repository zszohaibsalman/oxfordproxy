import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface DbOfficer {
  id: string;
  name: string;
  designation: string;
  organization: string;
  signature_url: string | null;
  stamp_url: string | null;
  is_active: boolean;
}

export const useOfficers = () => {
  const [dbOfficers, setDbOfficers] = useState<DbOfficer[]>([]);
  const [loadingOfficers, setLoadingOfficers] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await (supabase.from('officers') as any)
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: true });
      if (data) setDbOfficers(data);
      setLoadingOfficers(false);
    };
    fetch();
  }, []);

  return { dbOfficers, loadingOfficers };
};
