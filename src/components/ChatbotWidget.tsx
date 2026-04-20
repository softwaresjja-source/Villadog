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
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';
import { calculateDeliveryTime } from '@/lib/routing';
// WhatsApp SVG icon component
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

const MySwal = withReactContent(Swal);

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

    const routing = await calculateDeliveryTime(details.address);
    if (!routing.validAddress) {
      addMessage("bot", "La dirección ingresada no parece ser válida o no se pudo ubicar en Montería. Por favor escribe una calle más precisa (ej. Cl 35 #15-51).");
      setSending(false);
      return;
    }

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
        estimated_time_minutes: routing.estimatedTotalTimeMinutes,
      } as any);

      localStorage.setItem('villaDog_lastOrderId', order.id);
      localStorage.setItem('villaDog_lastOrderTime', Date.now().toString());
      localStorage.setItem('villaDog_lastOrderEstimated', String(routing.estimatedTotalTimeMinutes));

      addMessage("user", `Mis datos: ${details.name}, ${details.phone}, ${details.address}.`);
      addMessage(
        "bot",
        `Pedido confirmado en Chat. Tiempo aprox: ${routing.estimatedTotalTimeMinutes} min.`
      );
      setStep("done");
      
      await MySwal.fire({
        title: '¡Pedido Confirmado!',
        html: `<p>Tu dirección ha sido validada.</p><b>Estaremos en tu puerta en aprox. <span style="color:#16a34a;font-size:1.2em;">${routing.estimatedTotalTimeMinutes} min</span></b>.`,
        icon: 'success',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#16a34a'
      });

      setDetails({ name: "", phone: "", address: "", paymentMethod: "efectivo", paymentProof: "" });
      setQuantities({});
      setStep("intro");
      setOpen(false);
    } catch {
      addMessage("bot", "No pude enviar el pedido ahora mismo. Intenta nuevamente en unos segundos.");
    } finally {
      setSending(false);
    }
  };

  if (pathname.startsWith("/Villadog-1234")) {
    return null;
  }

  return (
    <>
      {!open && (
        <div className="fixed bottom-6 right-5 z-50 flex flex-col gap-3 items-end">
          <a
            href="https://wa.me/573052773009?text=Hola,%20quiero%20hacer%20un%20pedido"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-110"
            aria-label="Pedir por WhatsApp"
          >
            <WhatsAppIcon className="h-6 w-6" />
          </a>

          <button
            onClick={() => setOpen(true)}
            className="inline-flex h-14 items-center gap-2 rounded-full bg-primary px-4 text-white shadow-lg transition hover:opacity-90"
            aria-label="Abrir chatbot"
          >
            <MessageCircle className="h-6 w-6" />
            <span className="text-sm font-semibold">Chat de pedidos</span>
          </button>
        </div>
      )}

      {open && (
        <div className="fixed bottom-6 right-5 z-50 w-[350px] max-w-[92vw] rounded-2xl border bg-white shadow-2xl">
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
                  onValueChange={(value) => { if (value) setDetails((prev) => ({ ...prev, paymentMethod: value })); }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Método de pago" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="efectivo">Efectivo</SelectItem>
                    <SelectItem value="nequi">Nequi</SelectItem>
                    <SelectItem value="bancolombia">Bancolombia</SelectItem>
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
