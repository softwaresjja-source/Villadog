import { mockOrders } from "@/data/mockDb";
import { OrderStatus } from "@/types/database";
import { CreateOrderPayload, OrderWithItems } from "@/types/orderApi";
import { isSupabaseConfigured, supabase } from "@database/supabaseClient";

const memoryOrders: OrderWithItems[] = [];

function getStore() {
  return memoryOrders.length > 0 ? memoryOrders : (mockOrders as OrderWithItems[]);
}

function normalizeStatus(status: string): OrderStatus {
  const allowed: OrderStatus[] = ["Pendiente", "En Preparación", "En Camino", "Entregado", "Cancelado"];
  return allowed.includes(status as OrderStatus) ? (status as OrderStatus) : "Pendiente";
}

export async function listOrders(): Promise<OrderWithItems[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return (data as OrderWithItems[]) ?? [];
  }

  return [...getStore()];
}

export async function createOrder(payload: CreateOrderPayload): Promise<OrderWithItems> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("orders")
      .insert({
        customer_name: payload.customer_name,
        phone: payload.phone,
        address: payload.address,
        total: payload.total,
        delivery_fee: payload.delivery_fee,
        status: "Pendiente",
        payment_method: payload.payment_method,
        source: payload.source,
        items: payload.items,
        is_edited: payload.is_edited,
        payment_proof: payload.payment_proof,
        estimated_time_minutes: payload.estimated_time_minutes,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as OrderWithItems;
  }

  const store = getStore();
  const nextOrderNumber = store.length > 0 ? Math.max(...store.map((o) => o.order_number)) + 1 : 1001;

  const newOrder: OrderWithItems = {
    id: Math.random().toString(36).slice(2),
    order_number: nextOrderNumber,
    customer_name: payload.customer_name,
    phone: payload.phone,
    address: payload.address,
    total: payload.total,
    delivery_fee: payload.delivery_fee,
    status: "Pendiente",
    created_at: new Date().toISOString(),
    payment_method: payload.payment_method,
    source: payload.source,
    items: payload.items,
    is_edited: payload.is_edited,
    payment_proof: payload.payment_proof,
    estimated_time_minutes: payload.estimated_time_minutes,
  };

  store.push(newOrder);
  return newOrder;
}

export async function updateOrderStatus(orderId: string, status: string, cancellationReason?: string): Promise<OrderWithItems> {
  const normalized = normalizeStatus(status);

  if (isSupabaseConfigured && supabase) {
    const updatePayload: any = { status: normalized };
    if (normalized === "Cancelado" && cancellationReason) {
      updatePayload.cancellation_reason = cancellationReason;
    }

    const { data, error } = await supabase
      .from("orders")
      .update(updatePayload)
      .eq("id", orderId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as OrderWithItems;
  }

  const store = getStore();
  const order = store.find((item) => item.id === orderId);
  if (!order) {
    throw new Error("Pedido no encontrado");
  }

  order.status = normalized;
  if (normalized === "Cancelado" && cancellationReason) {
    order.cancellation_reason = cancellationReason;
  }
  return order;
}
