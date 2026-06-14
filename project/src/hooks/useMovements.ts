import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Movement } from '../types';

export function useMovements() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMovements = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('movements')
      .select('*, product:products(name, unit)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) {
      setError(error.message);
    } else {
      setMovements((data as Movement[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchMovements();
  }, [fetchMovements]);

  // Registers a return: inserts a 'return' movement and increments product stock
  const applyReturn = async (
    productId: string,
    currentQty: number,
    quantity: number,
    notes: string
  ): Promise<{ error: string | null }> => {
    const { error: movErr } = await supabase.from('movements').insert([{
      product_id: productId,
      type: 'return',
      quantity,
      notes: notes.trim(),
    }]);
    if (movErr) return { error: movErr.message };

    const { error: updErr } = await supabase
      .from('products')
      .update({ quantity: currentQty + quantity })
      .eq('id', productId);
    if (updErr) return { error: updErr.message };

    await fetchMovements();
    return { error: null };
  };

  return { movements, loading, error, fetchMovements, applyReturn };
}
