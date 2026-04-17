import { NextRequest, NextResponse } from "next/server";
import { updateOrderStatus } from "@backend/ordersRepository";

type Params = Promise<{ id: string }>;

export async function PATCH(request: NextRequest, context: { params: Params }) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { status?: string; cancellation_reason?: string };

    if (!body.status) {
      return NextResponse.json({ error: "Estado requerido" }, { status: 400 });
    }

    const updated = await updateOrderStatus(id, body.status, body.cancellation_reason);
    return NextResponse.json({ order: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error actualizando estado";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
