import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Product } from '../types';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface SaleRecord {
  id: string;
  total: number;
  notes: string;
  seller: string;
  client_name?: string;
  client_cedula?: string;
  client_phone?: string;
  created_at: string;
  sale_items?: {
    product_name: string;
    quantity: number;
    unit: string;
  }[];
}

export interface SaleClientSnapshot {
  name: string;
  cedula: string;
  phone: string;
}

export function useSales() {
  const [todaySales, setTodaySales] = useState<SaleRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTodaySales = useCallback(async () => {
    setLoading(true);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { data } = await supabase
      .from('sales')
      .select('*, sale_items(product_name, quantity, unit)')
      .gte('created_at', today.toISOString())
      .order('created_at', { ascending: false });
    setTodaySales(data || []);
    setLoading(false);
  }, []);

  const confirmSale = async (
    cart: CartItem[],
    notes: string,
    seller: string,
    client: SaleClientSnapshot | null = null
  ): Promise<{ error: string | null }> => {
    if (cart.length === 0) return { error: 'El carrito está vacío.' };

    // Validate stock
    for (const item of cart) {
      if (item.product.quantity < item.quantity) {
        return { error: `Stock insuficiente para "${item.product.name}". Disponible: ${item.product.quantity} ${item.product.unit}` };
      }
    }

    // Create sale record
    const { data: saleData, error: saleErr } = await supabase
      .from('sales')
      .insert([{
        total: 0,
        notes: notes.trim(),
        seller: seller.trim(),
        client_name: client?.name ?? '',
        client_cedula: client?.cedula ?? '',
        client_phone: client?.phone ?? '',
      }])
      .select()
      .single();
    if (saleErr) return { error: saleErr.message };

    // Insert sale items
    const items = cart.map((item) => ({
      sale_id: saleData.id,
      product_id: item.product.id,
      product_name: item.product.name,
      quantity: item.quantity,
      unit: item.product.unit,
    }));
    const { error: itemsErr } = await supabase.from('sale_items').insert(items);
    if (itemsErr) return { error: itemsErr.message };

    // Record movements and update stock for each product
    for (const item of cart) {
      const newQty = item.product.quantity - item.quantity;
      await supabase.from('movements').insert([{
        product_id: item.product.id,
        type: 'out',
        quantity: item.quantity,
        notes: `Venta caja - ${seller}${notes ? ' - ' + notes : ''}`,
      }]);
      await supabase.from('products').update({ quantity: newQty }).eq('id', item.product.id);
    }

    await fetchTodaySales();
    return { error: null };
  };

  const todayTotal = todaySales.reduce((sum, s) => sum + (s.total ?? 0), 0);
  const todayCount = todaySales.length;

  return { todaySales, loading, fetchTodaySales, confirmSale, todayTotal, todayCount };
}
