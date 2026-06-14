export interface Product {
  id: string;
  name: string;
  barcode: string | null;
  quantity: number;
  min_quantity: number;
  unit: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Movement {
  id: string;
  product_id: string;
  type: 'in' | 'out' | 'return';
  quantity: number;
  notes: string;
  created_at: string;
  product?: Pick<Product, 'name' | 'unit'>;
}

export interface ProductFormData {
  name: string;
  barcode: string;
  quantity: number;
  min_quantity: number;
  unit: string;
  description: string;
}

export interface StockMovementData {
  type: 'in' | 'out';
  quantity: number;
  notes: string;
}

export interface Client {
  id: string;
  name: string;
  cedula: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

export interface MayoristaClient {
  id: string;
  name: string;
  phone: string;
  created_at: string;
  updated_at: string;
}
