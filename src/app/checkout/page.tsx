"use client";

import { useState } from "react";
import Image from "next/image";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useCartStore } from "@/store/cartStore";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Minus, Plus, Trash2, ArrowLeft, Truck, CreditCard, Banknote, ShieldCheck } from "lucide-react";
import Link from "next/link";
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';
import { calculateDeliveryTime } from '@/lib/routing';

const MySwal = withReactContent(Swal);
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { submitOrder } from "@frontend/ordersApi";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, updateQuantity, getSubtotal, getDeliveryFee, getTotal, clearCart } = useCartStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
    instructions: "",
    paymentMethod: "efectivo",
    paymentProof: ""
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast.error("La imagen es muy grande (máximo 5MB)");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, paymentProof: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error("El carrito está vacío");
      return;
    }
    if (["nequi", "bancolombia"].includes(formData.paymentMethod) && !formData.paymentProof) {
      toast.error("Por favor adjunta la captura de la transferencia");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const routing = await calculateDeliveryTime(formData.address);
      if (!routing.validAddress) {
        setIsSubmitting(false);
        toast.error("La dirección ingresada no parece ser válida o no se pudo geolocalizar en Montería. Por favor sé más específico (ej. Cl 35 #15-51).", { duration: 6000 });
        return;
      }
      const orderData = {
        customer_name: formData.name,
        phone: formData.phone,
        address: `${formData.address}${formData.instructions ? ` (${formData.instructions})` : ''}`,
        total: getTotal(),
        delivery_fee: getDeliveryFee(),
        payment_method: formData.paymentMethod,
        source: "checkout" as const,
        items: items.map(i => ({
          product_id: i.product.id,
          product_name: i.product.name,
          quantity: i.quantity,
          unit_price: i.product.price,
        })),
        payment_proof: formData.paymentProof ? formData.paymentProof : undefined,
      };

      const newOrder = await submitOrder(orderData);
      
      localStorage.setItem('villaDog_lastOrderId', newOrder.id);
      localStorage.setItem('villaDog_lastOrderTime', Date.now().toString());
      localStorage.setItem('villaDog_lastOrderEstimated', String(routing.estimatedTotalTimeMinutes));

      await MySwal.fire({
        title: '¡Pedido Confirmado!',
        html: `<p>Hemos validado tu dirección de destino.</p><b>Tu pedido llegará en aproximadamente <span style="color:#16a34a;font-size:1.2em;">${routing.estimatedTotalTimeMinutes} minutos</span></b>.`,
        icon: 'success',
        confirmButtonText: 'Volver a la Tienda',
        confirmButtonColor: '#16a34a'
      });
      
      clearCart();
      router.push("/");
    } catch {
      toast.error("Ha ocurrido un error procesando el pedido.");
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppCheckout = async () => {
    if (items.length === 0) {
      toast.error("El carrito está vacío");
      return;
    }

    if (!formData.name || !formData.phone || !formData.address) {
      toast.error("Completa nombre, celular y dirección antes de continuar");
      return;
    }

    setIsSubmitting(true);
    try {
      const message = items
        .map((item) => `${item.quantity}x ${item.product.name}`)
        .join(", ");

      const response = await fetch("/api/whatsapp/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: formData.name,
          phone: formData.phone,
          address: `${formData.address}${formData.instructions ? ` (${formData.instructions})` : ""}`,
          message,
        }),
      });

      if (!response.ok) {
        throw new Error("No se pudo iniciar pedido por WhatsApp");
      }

      const data = (await response.json()) as { whatsapp_url: string; order: { order_number: number } };
      clearCart();
      window.open(data.whatsapp_url, "_blank", "noopener,noreferrer");
      setTimeout(() => {
        router.push("/");
      }, 1000);
    } catch {
      toast.error("No se pudo enviar el pedido por WhatsApp");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <Link href="/" className="inline-flex items-center text-sm font-medium text-neutral-500 hover:text-primary mb-8 transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Menú
        </Link>
        
        <h1 className="text-3xl font-bold tracking-tight mb-8">Finalizar Pedido</h1>
        
        {items.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border shadow-sm">
            <ShoppingCartIcon className="mx-auto h-16 w-16 text-neutral-300 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Tu carrito está vacío</h2>
            <p className="text-neutral-500 mb-8">Agrega algunos de nuestros deliciosos productos.</p>
            <Button onClick={() => window.location.href = "/"}>
              Ir a comprar
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Form Column */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              <form id="checkout-form" onSubmit={handleSubmit}>
                <Card className="border-none shadow-md overflow-hidden">
                  <div className="bg-neutral-50 border-b px-6 py-4 flex items-center">
                    <div className="bg-primary/10 p-2 rounded-full mr-3 text-primary">
                      <Truck className="h-5 w-5" />
                    </div>
                    <h2 className="text-xl font-bold">Datos de Envío</h2>
                  </div>
                  <CardContent className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="name">Nombre Completo *</Label>
                        <Input 
                          id="name" name="name" 
                          required placeholder="Ej. Juan Pérez"
                          value={formData.name} onChange={handleInputChange}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Celular *</Label>
                        <Input 
                          id="phone" name="phone" type="tel" 
                          required placeholder="Ej. 300 123 4567"
                          value={formData.phone} onChange={(e) => {
                            const val = e.target.value.replace(/\\D/g, '').slice(0, 10);
                            setFormData(prev => ({ ...prev, phone: val }));
                          }}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="address">Dirección Detallada *</Label>
                      <Input 
                        id="address" name="address" 
                        required placeholder="Ej. Calle 123 # 45 - 67 Apto 801"
                        value={formData.address} onChange={handleInputChange}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="instructions">Instrucciones Adicionales</Label>
                      <Textarea 
                        id="instructions" name="instructions" 
                        placeholder="Dejar en portería, timbre dañado..." 
                        className="resize-none"
                        value={formData.instructions} onChange={handleInputChange}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-none shadow-md overflow-hidden mt-6">
                  <div className="bg-neutral-50 border-b px-6 py-4 flex items-center">
                    <div className="bg-primary/10 p-2 rounded-full mr-3 text-primary">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <h2 className="text-xl font-bold">Método de Pago</h2>
                  </div>
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <Label>Selecciona tu medio de pago (Al recibir o contra entrega)</Label>
                      <Select 
                        value={formData.paymentMethod} 
                        onValueChange={(v) => { if (v) setFormData(p => ({...p, paymentMethod: v})) }}
                      >
                        <SelectTrigger className="w-full h-12">
                          <SelectValue placeholder="Método de pago" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="efectivo"><div className="flex items-center"><Banknote className="mr-2 h-4 w-4" /> Efectivo</div></SelectItem>
                          <SelectItem value="nequi"><div className="flex items-center"><CreditCard className="mr-2 h-4 w-4 text-purple-600" /> Nequi</div></SelectItem>
                          <SelectItem value="bancolombia"><div className="flex items-center"><CreditCard className="mr-2 h-4 w-4 text-yellow-600" /> Transferencia Bancolombia</div></SelectItem>
                        </SelectContent>
                      </Select>

                      {["nequi", "bancolombia"].includes(formData.paymentMethod) && (
                        <div className="pt-4 space-y-2 border-t mt-4">
                          <Label>Sube la Captura de la Transferencia *</Label>
                          <Input 
                            type="file" 
                            accept="image/*" 
                            onChange={handleFileUpload} 
                            className="text-sm cursor-pointer"
                          />
                          {formData.paymentProof && (
                            <p className="text-xs text-green-600 font-semibold mt-1">✓ Comprobante cargado correctamente</p>
                          )}
                        </div>
                      )}

                      <p className="text-xs text-neutral-500 flex items-center mt-2">
                        <ShieldCheck className="h-3 w-3 mr-1" /> Tu pago es seguro y procesado al recibir tu pedido.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </form>
            </div>
            
            {/* Summary Column */}
            <div className="lg:col-span-5 xl:col-span-4 sticky top-24">
              <Card className="border-none shadow-md overflow-hidden border border-neutral-100">
                <div className="bg-neutral-900 border-b px-6 py-4">
                  <h2 className="text-xl font-bold text-white">Resumen del Pedido</h2>
                </div>
                <CardContent className="p-0">
                  <div className="max-h-[40vh] overflow-y-auto p-6 space-y-6">
                    {items.map((item) => (
                      <div key={item.product.id} className="flex items-start gap-4">
                        <div className="relative h-16 w-16 shrink-0 rounded-lg overflow-hidden border">
                          <Image src={item.product.image_url} alt={item.product.name} fill className="object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-sm text-neutral-900 line-clamp-1">{item.product.name}</h4>
                          <p className="text-primary font-bold text-sm mb-2">{formatPrice(item.product.price)}</p>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center rounded-md border border-neutral-200">
                              <button 
                                type="button" 
                                onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                                className="px-2 py-1 text-neutral-500 hover:text-primary hover:bg-neutral-100 transition-colors"
                              >
                                {item.quantity <= 1 ? <Trash2 className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                              </button>
                              <span className="w-8 text-center text-xs font-medium">{item.quantity}</span>
                              <button 
                                type="button" 
                                onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                className="px-2 py-1 text-neutral-500 hover:text-primary hover:bg-neutral-100 transition-colors"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm">{formatPrice(item.product.price * item.quantity)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="bg-neutral-50 p-6 border-t border-neutral-100 space-y-3">
                    <div className="flex justify-between text-sm text-neutral-600">
                      <span>Subtotal</span>
                      <span>{formatPrice(getSubtotal())}</span>
                    </div>
                    <div className="flex justify-between text-sm text-neutral-600">
                      <span>Domicilio <span className="text-[10px] bg-neutral-200 px-1.5 rounded ml-1">Gratis &gt; $35mil</span></span>
                      <span>{getDeliveryFee() === 0 ? <span className="text-green-600 font-semibold">Gratis</span> : formatPrice(getDeliveryFee())}</span>
                    </div>
                    <div className="pt-3 border-t flex justify-between items-center">
                      <span className="font-bold text-lg">Total</span>
                      <span className="font-black text-xl text-primary">{formatPrice(getTotal())}</span>
                    </div>
                  </div>
                  
                  <div className="p-6 pt-2">
                    <Button 
                      type="submit" 
                      form="checkout-form"
                      className="w-full h-14 text-lg font-bold shadow-lg"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? "Procesando..." : "Confirmar Pedido"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3 w-full h-12 font-semibold border-green-500 text-green-600 hover:bg-green-50"
                      onClick={handleWhatsAppCheckout}
                      disabled={isSubmitting}
                    >
                      Pedir por WhatsApp
                    </Button>
                  </div>
                  
                </CardContent>
              </Card>
            </div>
            
          </div>
        )}
      </main>
      
      <Footer />
    </div>
  );
}

function ShoppingCartIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </svg>
  );
}
