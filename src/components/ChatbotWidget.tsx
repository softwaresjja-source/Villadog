"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { MessageCircle, X, Minus, Plus, Send } from "lucide-react";
import { CHATBOT_MENU } from "@/data/chatbotMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { submitOrder } from "@frontend/ordersApi";
import { formatPrice } from "@/lib/utils";
import { useRouter, usePathname } from "next/navigation";

type Step = "intro" | "selecting" | "confirm" | "details" | "done";

interface ChatMessage {
  id: string;
  from: "bot" | "user";
  text: string;
}

export function ChatbotWidget() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("intro");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      from: "bot",
      text: "Hola, soy el asistente de Villa Dog. Te ayudo a pedir domicilio. ¿Empezamos?",
    },
  ]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [orderComment, setOrderComment] = useState("");
  const [sending, setSending] = useState(false);
  const [details, setDetails] = useState({
    name: "",
    phone: "",
    address: "",
    paymentMethod: "efectivo",
    paymentProof: "",
  });
  const [isEditingLastOrder, setIsEditingLastOrder] = useState(false);

  const pathname = usePathname();

  const selectedItems = useMemo(
    () =>
      CHATBOT_MENU.filter((item) => (quantities[item.id] ?? 0) > 0).map((item) => ({
        ...item,
        quantity: quantities[item.id] ?? 0,
      })),
    [quantities]
  );

  const orderTotal = useMemo(
    () => selectedItems.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [selectedItems]
  );

  const addMessage = (from: "bot" | "user", text: string) => {
    setMessages((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, from, text }]);
  };

  const updateQty = (id: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max((prev[id] ?? 0) + delta, 0);
      return { ...prev, [id]: next };
    });
  };

  const handleStart = () => {
    setStep("selecting");
    addMessage("user", "Sí, quiero hacer un domicilio.");
    addMessage(
      "bot",
      "Perfecto. Selecciona los productos y cantidades. Si quieres, agrega comentarios como: perro sin cebolla."
    );
  };

  const handleContinueToConfirm = () => {
    if (selectedItems.length === 0) {
      addMessage("bot", "Necesito al menos un producto para continuar.");
      return;
    }

    const summary = selectedItems.map((item) => `${item.quantity}x ${item.name}`).join(", ");
    addMessage("user", `Quiero: ${summary}${orderComment ? `. Comentario: ${orderComment}` : ""}`);
    addMessage("bot", `¿Confirmas este pedido por ${formatPrice(orderTotal)}?`);
    setStep("confirm");
  };

  const handleConfirmed = () => {
    setStep("details");
    addMessage("user", "Sí, confirmo mi pedido.");
    addMessage("bot", "Excelente. Completa tus datos para confirmar el domicilio.");
  };

  const handleSendOrder = async () => {
    if (!details.name || !details.phone || !details.address) {
      addMessage("bot", "Por favor completa nombre, celular y dirección.");
      return;
    }

    if (details.paymentMethod !== "efectivo" && !details.paymentProof) {
      addMessage("bot", "Si pagas por transferencia, debes subir la imagen del comprobante.");
      return;
    }

    setSending(true);
    try {
      const extraNotes = [
        orderComment ? `Comentario del pedido: ${orderComment}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      const order = await submitOrder({
        customer_name: details.name,
        phone: details.phone,
        address: extraNotes ? `${details.address} (${extraNotes})` : details.address,
        total: orderTotal,
        delivery_fee: 0,
        payment_method: details.paymentMethod,
        source: "whatsapp",
        items: selectedItems.map((item) => ({
          product_id: item.id,
          product_name: item.name,
          quantity: item.quantity,
          unit_price: item.price,
        })),
        is_edited: isEditingLastOrder,
        payment_proof: details.paymentProof ? details.paymentProof : undefined,
      } as any);

      addMessage("user", `Mis datos: ${details.name}, ${details.phone}, ${details.address}.`);
      addMessage(
        "bot",
        `Pedido confirmado. Tu orden #${order.order_number} ya fue enviada al administrador y está en preparación.`
      );
      setStep("done");
      setTimeout(() => {
        router.push("/admin");
      }, 1500);
    } catch {
      addMessage("bot", "No pude enviar el pedido ahora mismo. Intenta nuevamente en unos segundos.");
    } finally {
      setSending(false);
    }
  };

  if (pathname === "/admin") {
    return null;
  }

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-24 right-5 z-50 inline-flex h-14 items-center gap-2 rounded-full bg-primary px-4 text-white shadow-lg transition hover:opacity-90"
          aria-label="Abrir chatbot"
        >
          <MessageCircle className="h-6 w-6" />
          <span className="text-sm font-semibold">Chat de pedidos</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-24 right-5 z-50 w-[350px] max-w-[92vw] rounded-2xl border bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b bg-neutral-900 px-4 py-3 text-white rounded-t-2xl">
            <div>
              <p className="text-sm font-bold">Asistente Villa Dog</p>
              <p className="text-xs text-neutral-300">Pedidos a domicilio</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Cerrar chatbot">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="max-h-[55vh] overflow-y-auto p-3 space-y-2">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.from === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                    msg.from === "user" ? "bg-primary text-white" : "bg-neutral-100 text-neutral-900"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t p-3 space-y-3">
            {step === "intro" && (
              <Button onClick={handleStart} className="w-full">
                Empezar pedido
              </Button>
            )}

            {step === "selecting" && (
              <>
                <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                  {CHATBOT_MENU.map((item) => (
                    <div key={item.id} className="rounded-lg border p-2">
                      <div className="flex items-start gap-2">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border">
                          <Image
                            src={item.image_url}
                            alt={item.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 text-sm">
                          <p className="font-semibold leading-tight">{item.name}</p>
                          <p className="text-primary font-bold">{formatPrice(item.price)}</p>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-end gap-2">
                        <button
                          onClick={() => updateQty(item.id, -1)}
                          className="rounded-md border p-1"
                          aria-label={`Quitar ${item.name}`}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-6 text-center text-sm">{quantities[item.id] ?? 0}</span>
                        <button
                          onClick={() => updateQty(item.id, 1)}
                          className="rounded-md border p-1"
                          aria-label={`Agregar ${item.name}`}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <Textarea
                  value={orderComment}
                  onChange={(e) => setOrderComment(e.target.value)}
                  placeholder="Comentario: ej. perro sin cebolla"
                  className="h-20 resize-none"
                />
                <Button onClick={handleContinueToConfirm} className="w-full">
                  Continuar
                </Button>
              </>
            )}

            {step === "confirm" && (
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={handleConfirmed}>Confirmar</Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setStep("selecting");
                    addMessage("user", "Quiero corregir el pedido.");
                  }}
                >
                  Editar
                </Button>
              </div>
            )}

            {step === "details" && (
              <>
                <Input
                  placeholder="Nombre completo"
                  value={details.name}
                  onChange={(e) => setDetails((prev) => ({ ...prev, name: e.target.value }))}
                />
                <Input
                  placeholder="Celular"
                  value={details.phone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setDetails((prev) => ({ ...prev, phone: val }));
                  }}
                />
                <Input
                  placeholder="Dirección"
                  value={details.address}
                  onChange={(e) => setDetails((prev) => ({ ...prev, address: e.target.value }))}
                />
                <Select
                  value={details.paymentMethod}
                  onValueChange={(value) => setDetails((prev) => ({ ...prev, paymentMethod: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Método de pago" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="efectivo">Efectivo</SelectItem>
                    <SelectItem value="transferencia">Transferencia</SelectItem>
                  </SelectContent>
                </Select>
                {details.paymentMethod !== "efectivo" && (
                  <div className="space-y-1 mt-2">
                    <p className="text-xs font-semibold text-neutral-600">Comprobante de pago (Imagen):</p>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setDetails((prev) => ({ ...prev, paymentProof: reader.result as string }));
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="text-xs cursor-pointer"
                    />
                    {details.paymentProof && (
                      <p className="text-[10px] text-green-600 font-bold mt-1">✓ Comprobante cargado</p>
                    )}
                  </div>
                )}
                <Button onClick={handleSendOrder} disabled={sending} className="w-full">
                  <Send className="h-4 w-4 mr-2" />
                  {sending ? "Enviando..." : "Enviar pedido"}
                </Button>
              </>
            )}

            {step === "done" && (
              <div className="space-y-2">
                <Button
                  className="w-full"
                  onClick={() => {
                    setStep("intro");
                    setIsEditingLastOrder(false);
                    setMessages([
                      {
                        id: "restart",
                        from: "bot",
                        text: "Si quieres, puedo ayudarte con otro pedido.",
                      },
                    ]);
                    setQuantities({});
                    setOrderComment("");
                    setDetails({
                      name: "",
                      phone: "",
                      address: "",
                      paymentMethod: "efectivo",
                      paymentProof: "",
                    });
                  }}
                >
                  Hacer otro pedido
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setIsEditingLastOrder(true);
                    setStep("selecting");
                    addMessage("user", "Quiero editar este último pedido.");
                    addMessage("bot", "Perfecto, modifica los productos de tu pedido y vuelve a confirmar.");
                  }}
                >
                  Editar pedido enviado
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
