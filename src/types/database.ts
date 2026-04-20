export type Category = "Perros Calientes" | "Combos" | "Hamburguesas" | "Bebidas";

export interface Product {
  id: string;
  name: string;
  category: Category | string;
  description: string;
  price: number;
  image_url: string;
}

export type OrderStatus = "Pendiente" | "En Preparación" | "En Camino" | "Entregado" | "Cancelado";

export interface Order {
  id: string;
  order_number: number;
  customer_name: string;
  phone: string;
  address: string;
  total: number;
  delivery_fee: number;
  status: OrderStatus;
  created_at: string;
  is_edited?: boolean;
  payment_proof?: string;
  cancellation_reason?: string;
  estimated_time_minutes?: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  product?: Product; // for joined queries
}
