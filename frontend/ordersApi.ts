import { OrderStatus } from "@/types/database";
import { CreateOrderPayload, OrderWithItems } from "@/types/orderApi";

export async function fetchOrders(): Promise<OrderWithItems[]> {
  const response = await fetch("/api/orders", { cache: "no-store" });
  if (!response.ok) throw new Error("No se pudieron cargar los pedidos");
  const data = (await response.json()) as { orders: OrderWithItems[] };
  return data.orders ?? [];
}

export async function submitOrder(payload: CreateOrderPayload): Promise<OrderWithItems> {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) throw new Error("No se pudo crear el pedido");
  const data = (await response.json()) as { order: OrderWithItems };
  return data.order;
}

export async function patchOrderStatus(orderId: string, status: OrderStatus, cancellationReason?: string): Promise<OrderWithItems> {
  const response = await fetch(`/api/orders/${orderId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, cancellation_reason: cancellationReason }),
  });

  if (!response.ok) throw new Error("No se pudo actualizar el estado");
  const data = (await response.json()) as { order: OrderWithItems };
  return data.order;
}
