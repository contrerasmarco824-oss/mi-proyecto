import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Movement } from '../types';

export function useMayoristaMovements() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMovements = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('mayorista_movements')
      .select('*, product:mayorista_products(name, unit)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (err) {
      setError(err.message);
    } else {
      setMovements((data as Movement[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  const applyReturn = async (
    productId: string,
    currentQty: number,
    quantity: number,
    notes: string
  ): Promise<{ error: string | null }> => {
    const { error: movErr } = await supabase.from('mayorista_movements').insert([{
      product_id: productId,
      type: 'return',
      quantity,
      notes: notes.trim(),
    }]);
    if (movErr) return { error: movErr.message };

    const { error: updErr } = await supabase
      .from('mayorista_products')
      .update({ quantity: currentQty + quantity })
      .eq('id', productId);
    if (updErr) return { error: updErr.message };

    await fetchMovements();
    return { error: null };
  };

  return { movements, loading, error, fetchMovements, applyReturn };
}
