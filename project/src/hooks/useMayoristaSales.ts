import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Product } from '../types';

export interface MayoristaCartItem {
  product: Product;
  quantity: number;
}

export interface MayoristaSaleRecord {
  id: string;
  notes: string;
  seller: string;
  client_name: string;
  client_phone: string;
  created_at: string;
  mayorista_sale_items?: {
    product_name: string;
    quantity: number;
    unit: string;
  }[];
}

export function useMayoristaSales() {
  const [todaySales, setTodaySales] = useState<MayoristaSaleRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTodaySales = useCallback(async () => {
    setLoading(true);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { data } = await supabase
      .from('mayorista_sales')
      .select('*, mayorista_sale_items(product_name, quantity, unit)')
      .gte('created_at', today.toISOString())
      .order('created_at', { ascending: false });
    setTodaySales(data || []);
    setLoading(false);
  }, []);

  const confirmSale = async (
    cart: MayoristaCartItem[],
    notes: string,
    seller: string,
    clientName: string,
    clientPhone: string
  ): Promise<{ error: string | null }> => {
    if (cart.length === 0) return { error: 'El carrito está vacío.' };

    for (const item of cart) {
      if (item.product.quantity < item.quantity) {
        return { error: `Stock insuficiente para "${item.product.name}". Disponible: ${item.product.quantity} ${item.product.unit}` };
      }
    }

    const { data: saleData, error: saleErr } = await supabase
      .from('mayorista_sales')
      .insert([{ total: 0, notes: notes.trim(), seller: seller.trim(), client_name: clientName, client_phone: clientPhone }])
      .select()
      .single();
    if (saleErr) return { error: saleErr.message };

    const items = cart.map((item) => ({
      sale_id: saleData.id,
      product_id: item.product.id,
      product_name: item.product.name,
      quantity: item.quantity,
      unit: item.product.unit,
    }));
    const { error: itemsErr } = await supabase.from('mayorista_sale_items').insert(items);
    if (itemsErr) return { error: itemsErr.message };

    for (const item of cart) {
      const newQty = item.product.quantity - item.quantity;
      await supabase.from('mayorista_movements').insert([{
        product_id: item.product.id,
        type: 'out',
        quantity: item.quantity,
        notes: `Venta mayorista - ${seller}${notes ? ' - ' + notes : ''}`,
      }]);
      await supabase.from('mayorista_products').update({ quantity: newQty }).eq('id', item.product.id);
    }

    await fetchTodaySales();
    return { error: null };
  };

  const todayCount = todaySales.length;

  return { todaySales, loading, fetchTodaySales, confirmSale, todayCount };
}
