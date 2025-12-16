import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Invoice, InvoiceItem, DashboardStats } from '@/types/invoice';
import { toast } from 'sonner';

export const useInvoices = (filters?: {
  status?: string;
  customerId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}) => {
  return useQuery({
    queryKey: ['invoices', filters],
    queryFn: async () => {
      let query = supabase
        .from('invoices')
        .select(`
          *,
          customer:customers(*)
        `)
        .order('created_at', { ascending: false });

      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }
      if (filters?.customerId) {
        query = query.eq('customer_id', filters.customerId);
      }
      if (filters?.search) {
        query = query.ilike('invoice_number', `%${filters.search}%`);
      }
      if (filters?.startDate) {
        query = query.gte('invoice_date', filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte('invoice_date', filters.endDate);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as (Invoice & { customer: any })[];
    },
  });
};

export const useInvoice = (id: string | undefined) => {
  return useQuery({
    queryKey: ['invoice', id],
    queryFn: async () => {
      if (!id) return null;

      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .select(`
          *,
          customer:customers(*)
        `)
        .eq('id', id)
        .maybeSingle();

      if (invoiceError) throw invoiceError;
      if (!invoice) return null;

      const { data: items, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', id)
        .order('created_at');

      if (itemsError) throw itemsError;

      return {
        ...invoice,
        items: items || [],
      } as Invoice & { customer: any; items: InvoiceItem[] };
    },
    enabled: !!id,
  });
};

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      invoice,
      items,
    }: {
      invoice: Omit<Invoice, 'id' | 'invoice_number' | 'created_at' | 'updated_at' | 'customer' | 'items'>;
      items: Omit<InvoiceItem, 'id' | 'invoice_id'>[];
    }) => {
      // First, generate invoice number
      const { data: invoiceNumberData, error: invoiceNumberError } = await supabase
        .rpc('generate_invoice_number');

      if (invoiceNumberError) throw invoiceNumberError;

      // Create the invoice
      const { data: createdInvoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert({
          ...invoice,
          invoice_number: invoiceNumberData,
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Create invoice items
      const itemsWithInvoiceId = items.map((item) => ({
        ...item,
        invoice_id: createdInvoice.id,
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(itemsWithInvoiceId);

      if (itemsError) throw itemsError;

      return createdInvoice;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Invoice created successfully');
    },
    onError: (error) => {
      toast.error('Failed to create invoice: ' + error.message);
    },
  });
};

export const useUpdateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      invoice,
      items,
    }: {
      id: string;
      invoice: Partial<Invoice>;
      items?: Omit<InvoiceItem, 'id' | 'invoice_id'>[];
    }) => {
      // Update the invoice
      const { error: invoiceError } = await supabase
        .from('invoices')
        .update(invoice)
        .eq('id', id);

      if (invoiceError) throw invoiceError;

      // If items are provided, delete old items and insert new ones
      if (items) {
        const { error: deleteError } = await supabase
          .from('invoice_items')
          .delete()
          .eq('invoice_id', id);

        if (deleteError) throw deleteError;

        const itemsWithInvoiceId = items.map((item) => ({
          ...item,
          invoice_id: id,
        }));

        const { error: itemsError } = await supabase
          .from('invoice_items')
          .insert(itemsWithInvoiceId);

        if (itemsError) throw itemsError;
      }

      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Invoice updated successfully');
    },
    onError: (error) => {
      toast.error('Failed to update invoice: ' + error.message);
    },
  });
};

export const useDeleteInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('invoices').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Invoice deleted successfully');
    },
    onError: (error) => {
      toast.error('Failed to delete invoice: ' + error.message);
    },
  });
};

export const useDashboardStats = () => {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const { data: invoices, error: invoicesError } = await supabase
        .from('invoices')
        .select('status, grand_total, customer_id');

      if (invoicesError) throw invoicesError;

      const totalRevenue = invoices
        ?.filter((inv) => inv.status === 'Paid')
        .reduce((sum, inv) => sum + Number(inv.grand_total), 0) || 0;

      const outstandingAmount = invoices
        ?.filter((inv) => inv.status === 'Pending' || inv.status === 'Overdue')
        .reduce((sum, inv) => sum + Number(inv.grand_total), 0) || 0;

      const uniqueCustomers = new Set(invoices?.map((inv) => inv.customer_id));

      const stats: DashboardStats = {
        totalRevenue,
        outstandingAmount,
        totalClients: uniqueCustomers.size,
        totalInvoices: invoices?.length || 0,
        paidInvoices: invoices?.filter((inv) => inv.status === 'Paid').length || 0,
        pendingInvoices: invoices?.filter((inv) => inv.status === 'Pending').length || 0,
        overdueInvoices: invoices?.filter((inv) => inv.status === 'Overdue').length || 0,
      };

      return stats;
    },
  });
};
