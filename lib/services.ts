import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type PublicService = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  duration_minutes: number;
};

export async function getActiveServices() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('services')
      .select('id, name, code, description, duration_minutes')
      .eq('is_active', true)
      .order('name');

    return { services: (data ?? []) as PublicService[], error: error?.message ?? null };
  } catch (error) {
    return {
      services: [] as PublicService[],
      error: error instanceof Error ? error.message : 'Could not connect to the services database.',
    };
  }
}
