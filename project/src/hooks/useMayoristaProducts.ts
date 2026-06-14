import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Product, ProductFormData, StockMovementData } from '../types';

export function useMayoristaProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('mayorista_products')
      .select('*')
      .order('name');
    setLoading(false);
    if (err) { setError(err.message); return; }
    setProducts(data || []);
  }, []);

  const addProduct = async (data: ProductFormData): Promise<{ error: string | null }> => {
    const { error: err } = await supabase.from('mayorista_products').insert([{
      name: data.name.trim(),
      barcode: data.barcode.trim() || null,
      quantity: data.quantity,
      min_quantity: data.min_quantity,
      unit: data.unit,
      description: data.description.trim(),
    }]);
    if (err) return { error: err.message };
    await fetchProducts();
    return { error: null };
  };

  const addProductsBulk = async (
    rows: ProductFormData[]
  ): Promise<{ error: string | null; inserted: number }> => {
    const clean = rows
      .map((r) => ({
        name: r.name.trim(),
        barcode: r.barcode.trim() || null,
        quantity: Number(r.quantity) || 0,
        min_quantity: Number(r.min_quantity) || 0,
        unit: r.unit.trim() || 'unidad',
        description: r.description.trim(),
      }))
      .filter((r) => r.name.length > 0);
    if (clean.length === 0) return { error: 'No hay productos válidos para agregar.', inserted: 0 };
    const { error: err } = await supabase.from('mayorista_products').insert(clean);
    if (err) return { error: err.message, inserted: 0 };
    await fetchProducts();
    return { error: null, inserted: clean.length };
  };

  const updateProduct = async (id: string, data: ProductFormData): Promise<{ error: string | null }> => {
    const { error: err } = await supabase.from('mayorista_products').update({
      name: data.name.trim(),
      barcode: data.barcode.trim() || null,
      min_quantity: data.min_quantity,
      unit: data.unit,
      description: data.description.trim(),
    }).eq('id', id);
    if (err) return { error: err.message };
    await fetchProducts();
    return { error: null };
  };

  const deleteProduct = async (id: string): Promise<void> => {
    await supabase.from('mayorista_products').delete().eq('id', id);
    await fetchProducts();
  };

  const applyMovement = async (product: Product, data: StockMovementData): Promise<{ error: string | null }> => {
    if (data.type === 'out' && product.quantity < data.quantity) {
      return { error: `Stock insuficiente. Disponible: ${product.quantity} ${product.unit}` };
    }
    const newQty = data.type === 'in'
      ? product.quantity + data.quantity
      : product.quantity - data.quantity;

    const { error: movErr } = await supabase.from('mayorista_movements').insert([{
      product_id: product.id,
      type: data.type,
      quantity: data.quantity,
      notes: data.notes.trim(),
    }]);
    if (movErr) return { error: movErr.message };

    const { error: updErr } = await supabase
      .from('mayorista_products')
      .update({ quantity: newQty })
      .eq('id', product.id);
    if (updErr) return { error: updErr.message };

    await fetchProducts();
    return { error: null };
  };

  const searchProduct = async (query: string): Promise<Product[]> => {
    const q = query.trim();
    if (!q) return [];
    const byBarcode = products.find((p) => p.barcode === q);
    if (byBarcode) return [byBarcode];
    const exact = products.filter((p) => p.name.toLowerCase() === q.toLowerCase());
    if (exact.length > 0) return exact;
    return products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5);
  };

  const syncFromMain = async (): Promise<{ error: string | null; added: number }> => {
    const { data: mainProducts, error: mainErr } = await supabase
      .from('products')
      .select('name, barcode, min_quantity, unit, description');
    if (mainErr) return { error: mainErr.message, added: 0 };
    if (!mainProducts || mainProducts.length === 0) return { error: null, added: 0 };

    const { data: existing, error: exErr } = await supabase
      .from('mayorista_products')
      .select('name, barcode');
    if (exErr) return { error: exErr.message, added: 0 };

    const existingBarcodes = new Set((existing ?? []).map((p) => p.barcode).filter(Boolean));
    const existingNames = new Set((existing ?? []).map((p) => p.name.toLowerCase()));

    const toInsert = mainProducts
      .filter((p) => {
        if (p.barcode && existingBarcodes.has(p.barcode)) return false;
        if (existingNames.has(p.name.toLowerCase())) return false;
        return true;
      })
      .map((p) => ({
        name: p.name,
        barcode: p.barcode || null,
        quantity: 0,
        min_quantity: p.min_quantity ?? 0,
        unit: p.unit ?? 'unidad',
        description: p.description ?? '',
      }));

    if (toInsert.length === 0) return { error: null, added: 0 };

    const { error: insErr } = await supabase.from('mayorista_products').insert(toInsert);
    if (insErr) return { error: insErr.message, added: 0 };

    await fetchProducts();
    return { error: null, added: toInsert.length };
  };

  return { products, loading, error, fetchProducts, addProduct, addProductsBulk, updateProduct, deleteProduct, applyMovement, searchProduct, syncFromMain };
}
