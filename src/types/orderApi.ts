import { Order } from "@/types/database";

export interface OrderItemPayload {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface CreateOrderPayload {
  customer_name: string;
  phone: string;
  address: string;
  total: number;
  delivery_fee: number;
  payment_method: string;
  source: "checkout" | "whatsapp";
  items: OrderItemPayload[];
  is_edited?: boolean;
  payment_proof?: string;
  estimated_time_minutes?: number;
}

export interface OrderWithItems extends Order {
  payment_method?: string;
  source?: "checkout" | "whatsapp";
  items?: OrderItemPayload[];
}
