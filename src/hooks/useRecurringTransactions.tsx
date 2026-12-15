import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { computeNextRecurrenceDate } from '@/lib/format';

export interface RecurringTransaction {
  id: string;
  user_id: string;
  type: 'income' | 'expense';
  amount: number;
  category_id: string | null;
  description: string | null;
  frequency: string;
  next_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  categories?: { name: string; icon: string | null; color: string | null } | null;
}

export interface RecurringInput {
  type: 'income' | 'expense';
  amount: number;
  category_id: string;
  description: string;
  frequency: string;
  next_date: string;
}

export const useRecurringTransactions = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['recurring_transactions', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recurring_transactions')
        .select('*, categories(name, icon, color)')
        .order('next_date', { ascending: true });
      if (error) throw error;
      return data as RecurringTransaction[];
    },
    enabled: !!user,
  });
};

export const useAddRecurringTransaction = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (tx: RecurringInput) => {
      if (!user) throw new Error('You must be signed in');
      const { error } = await supabase
        .from('recurring_transactions')
        .insert({ ...tx, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
    },
  });
};

export const useUpdateRecurringTransaction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: RecurringInput & { id: string }) => {
      const { error } = await supabase
        .from('recurring_transactions')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
    },
  });
};

export const useToggleRecurring = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('recurring_transactions')
        .update({ is_active })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
    },
  });
};

export const useProcessRecurring = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (item: RecurringTransaction) => {
      if (!user) throw new Error('You must be signed in');
      const { error: insertError } = await supabase.from('transactions').insert({
        user_id: user.id,
        type: item.type,
        amount: item.amount,
        category_id: item.category_id,
        description: item.description || item.categories?.name || 'Recurring entry',
        date: item.next_date,
      });
      if (insertError) throw insertError;

      const nextDate = computeNextRecurrenceDate(item.next_date, item.frequency);
      const { error: updateError } = await supabase
        .from('recurring_transactions')
        .update({ next_date: nextDate })
        .eq('id', item.id);
      if (updateError) throw updateError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
    },
  });
};

export const useDeleteRecurring = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('recurring_transactions')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_transactions'] });
    },
  });
};
