import { supabase } from '../config/supabase.js';

export const paymentRepository = {
  async create(data) {
    const { data: row, error } = await supabase
      .from('payments')
      .insert(data)
      .select()
      .single();
    if (error) throw error;
    return row;
  },

  async findById(id) {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('id', id)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  },

  async findByCheckoutRequestId(checkoutRequestId) {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('checkoutRequestId', checkoutRequestId)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  },

  async findLatestByAppointmentId(appointmentId) {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('appointmentId', appointmentId)
      .order('initiatedAt', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  },

  async findAllByAppointmentId(appointmentId) {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('appointmentId', appointmentId)
      .order('initiatedAt', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async updateById(id, patch) {
    const { data, error } = await supabase
      .from('payments')
      .update({ ...patch, updatedAt: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async getRevenueStats() {
    const { data, error } = await supabase
      .from('payments')
      .select('amount, completedAt')
      .eq('status', 'paid');
    if (error) throw error;
    const rows = data || [];
    const totalRevenue = rows.reduce((sum, r) => sum + Number(r.amount), 0);
    return {
      totalRevenue,
      totalPaidSessions: rows.length,
      averageSessionRevenue: rows.length ? Math.round(totalRevenue / rows.length) : 0,
    };
  },
};
