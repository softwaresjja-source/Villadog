import { NextRequest, NextResponse } from "next/server";
import { createOrder, listOrders } from "@backend/ordersRepository";
import { CreateOrderPayload } from "@/types/orderApi";

export async function GET() {
  try {
    const orders = await listOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error consultando pedidos";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<CreateOrderPayload>;

    if (!body.customer_name || !body.phone || !body.address || !body.items || body.items.length === 0) {
      return NextResponse.json({ error: "Datos incompletos del pedido" }, { status: 400 });
    }

    const payload: CreateOrderPayload = {
      customer_name: body.customer_name,
      phone: body.phone,
      address: body.address,
      total: body.total ?? 0,
      delivery_fee: body.delivery_fee ?? 0,
      payment_method: body.payment_method ?? "efectivo",
      source: body.source ?? "checkout",
      items: body.items,
      is_edited: body.is_edited,
      payment_proof: body.payment_proof,
      estimated_time_minutes: body.estimated_time_minutes,
    };

    const order = await createOrder(payload);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error creando pedido";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
