import { NextRequest, NextResponse } from "next/server";
import { createOrder } from "@backend/ordersRepository";
import { CreateOrderPayload } from "@/types/orderApi";

const BUSINESS_PHONE = "573052773009";

function parseItems(message: string) {
  return message
    .split(",")
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((name, index) => ({
      product_id: `wa-${index + 1}`,
      product_name: name,
      quantity: 1,
      unit_price: 0,
    }));
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      customer_name?: string;
      phone?: string;
      address?: string;
      message?: string;
    };

    if (!body.customer_name || !body.phone || !body.address || !body.message) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }

    const items = parseItems(body.message);

    const payload: CreateOrderPayload = {
      customer_name: body.customer_name,
      phone: body.phone,
      address: body.address,
      total: 0,
      delivery_fee: 0,
      payment_method: "whatsapp",
      source: "whatsapp",
      items,
    };

    const order = await createOrder(payload);
    const text = encodeURIComponent(
      `Hola Villa Dog, soy ${body.customer_name}. Mi pedido #${order.order_number}: ${body.message}. Dirección: ${body.address}.`
    );

    return NextResponse.json({
      order,
      whatsapp_url: `https://wa.me/${BUSINESS_PHONE}?text=${text}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error procesando WhatsApp";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
