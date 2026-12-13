import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  month: number;
  year: number;
  created_at: string;
  updated_at: string;
}

export const useBudgets = (month?: number, year?: number) => {
  const { user } = useAuth();
  const m = month ?? new Date().getMonth() + 1;
  const y = year ?? new Date().getFullYear();

  return useQuery({
    queryKey: ['budgets', user?.id, m, y],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('month', m)
        .eq('year', y);
      if (error) throw error;
      return data as Budget[];
    },
    enabled: !!user,
  });
};

export const useSetBudget = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (input: { category_id: string; amount: number; month: number; year: number }) => {
      const { error } = await supabase
        .from('budgets')
        .upsert(
          { ...input, user_id: user!.id },
          { onConflict: 'user_id,category_id,month,year' }
        );
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budgets'] }),
  });
};

export const useDeleteBudget = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('budgets').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budgets'] }),
  });
};
