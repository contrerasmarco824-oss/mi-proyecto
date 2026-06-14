import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Product, ProductFormData, StockMovementData } from '../types';

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name');
    if (error) {
      setError(error.message);
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const addProduct = async (formData: ProductFormData): Promise<{ error: string | null }> => {
    const { error } = await supabase.from('products').insert([{
      name: formData.name.trim(),
      barcode: formData.barcode.trim() || null,
      quantity: formData.quantity,
      min_quantity: formData.min_quantity,
      unit: formData.unit.trim() || 'unidad',
      description: formData.description.trim(),
    }]);
    if (error) return { error: error.message };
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
    const { error } = await supabase.from('products').insert(clean);
    if (error) return { error: error.message, inserted: 0 };
    await fetchProducts();
    return { error: null, inserted: clean.length };
  };

  const updateProduct = async (id: string, formData: Partial<ProductFormData>): Promise<{ error: string | null }> => {
    const { error } = await supabase.from('products').update({
      name: formData.name?.trim(),
      barcode: formData.barcode?.trim() || null,
      min_quantity: formData.min_quantity,
      unit: formData.unit?.trim() || 'unidad',
      description: formData.description?.trim(),
    }).eq('id', id);
    if (error) return { error: error.message };
    await fetchProducts();
    return { error: null };
  };

  const deleteProduct = async (id: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) return { error: error.message };
    await fetchProducts();
    return { error: null };
  };

  const applyMovement = async (
    product: Product,
    movement: StockMovementData
  ): Promise<{ error: string | null }> => {
    const delta = movement.type === 'in' ? movement.quantity : -movement.quantity;
    const newQuantity = product.quantity + delta;
    if (newQuantity < 0) return { error: 'No hay suficiente stock para esta salida.' };

    const { error: movErr } = await supabase.from('movements').insert([{
      product_id: product.id,
      type: movement.type,
      quantity: movement.quantity,
      notes: movement.notes.trim(),
    }]);
    if (movErr) return { error: movErr.message };

    const { error: updErr } = await supabase
      .from('products')
      .update({ quantity: newQuantity })
      .eq('id', product.id);
    if (updErr) return { error: updErr.message };

    await fetchProducts();
    return { error: null };
  };

  const searchProduct = (query: string): Product | null => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return (
      products.find((p) => p.barcode === query.trim()) ||
      products.find((p) => p.name.toLowerCase() === q) ||
      products.find((p) => p.name.toLowerCase().includes(q)) ||
      null
    );
  };

  return {
    products,
    loading,
    error,
    fetchProducts,
    addProduct,
    addProductsBulk,
    updateProduct,
    deleteProduct,
    applyMovement,
    searchProduct,
  };
}
