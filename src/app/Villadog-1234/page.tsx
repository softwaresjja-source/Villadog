"use client";

import { useEffect, useState } from "react";
import { OrderStatus } from "@/types/database";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import { Clock, DollarSign, Package, LayoutDashboard, Eye, X, MapPin, Phone, CreditCard, CalendarDays, Globe } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";
import { fetchOrders, patchOrderStatus } from "@frontend/ordersApi";
import { OrderWithItems } from "@/types/orderApi";
import Link from "next/link";

export default function AdminDashboard() {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);
  const [proofModal, setProofModal] = useState<string | null>(null);

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const data = await fetchOrders();
        setOrders(data);
      } catch {
        toast.error("No se pudieron cargar los pedidos");
      }
    };

    loadOrders();
    const interval = setInterval(loadOrders, 2000);
    
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    document.cookie = "admin_token=; path=/; max-age=0";
    window.location.href = "/Villadog-1234/login";
  };

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      let reason: string | undefined = undefined;
      if (newStatus === "Cancelado") {
        const userInput = window.prompt("Por favor indica la razón para cancelar este pedido:");
        if (userInput === null) return;
        reason = userInput.trim() || "Sin motivo especificado";
      }

      const updatedOrder = await patchOrderStatus(orderId, newStatus, reason);
      setOrders((prev) => prev.map((item) => (item.id === orderId ? updatedOrder : item)));
      if (selectedOrder?.id === orderId) setSelectedOrder(updatedOrder);
      toast.success(`Pedido #${updatedOrder.order_number} actualizado a ${newStatus}`);
    } catch {
      toast.error("No se pudo actualizar el estado");
    }
  };

  const getStatusBadgeVariant = (status: OrderStatus) => {
    switch (status) {
      case "Cancelado": return "destructive";
      case "Pendiente": return "destructive";
      case "En Preparación": return "default";
      case "En Camino": return "secondary";
      case "Entregado": return "success" as any;
      default: return "default";
    }
  };

  const formatPaymentMethod = (method?: string) => {
    switch (method) {
      case "efectivo": return "💵 Efectivo";
      case "nequi": return "💜 Nequi";
      case "bancolombia": return "💛 Bancolombia";
      case "tarjeta": return "💳 Datáfono";
      default: return method || "No especificado";
    }
  };

  const formatSource = (source?: string) => {
    switch (source) {
      case "checkout": return "🌐 Página web";
      case "whatsapp": return "📱 WhatsApp Bot";
      default: return source || "Web";
    }
  };

  const totalRevenue = orders.filter(o => o.status !== "Pendiente" && o.status !== "Cancelado").reduce((acc, order) => acc + order.total, 0);
  const pendingOrders = orders.filter(o => o.status === "Pendiente").length;
  const todayOrders = orders.filter(o => {
    const d = new Date(o.created_at);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  return (
    <div className="flex flex-col min-h-screen bg-neutral-50/50">
      {/* Admin Navbar */}
      <header className="sticky top-0 z-50 w-full border-b bg-neutral-900 border-b-neutral-800">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-neutral-700">
              <Image src="/logo2.png" alt="Logo" fill sizes="32px" className="object-cover" />
            </div>
             <span className="text-xl font-bold tracking-tight text-white hidden sm:block">
              Villa <span className="text-secondary">Dog</span>
            </span>
            <Badge variant="destructive" className="ml-2 bg-primary">Admin</Badge>
          </div>
          <div className="flex gap-4 items-center">
            <Link href="/" className="text-neutral-400 hover:text-white text-sm transition-colors">Volver a tienda</Link>
            <Button variant="outline" size="sm" onClick={handleLogout} className="border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700 hover:text-white">
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </header>
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex items-center mb-8">
          <LayoutDashboard className="h-8 w-8 text-primary mr-3" />
          <h1 className="text-3xl font-bold tracking-tight">Panel de Administración</h1>
        </div>
        
        {/* Metrics Cards */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-neutral-500">Recaudación (Ventas confirmadas)</CardTitle>
              <DollarSign className="h-4 w-4 text-neutral-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatPrice(totalRevenue)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-neutral-500">Pedidos Pendientes</CardTitle>
              <Package className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{pendingOrders}</div>
              <p className="text-xs text-neutral-500">Requieren acción inmediata</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-neutral-500">Pedidos Hoy</CardTitle>
              <Clock className="h-4 w-4 text-neutral-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{todayOrders}</div>
              <p className="text-xs text-neutral-500">Total del día</p>
            </CardContent>
          </Card>
        </div>

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle>Últimos Pedidos</CardTitle>
            <CardDescription>Haz clic en el ícono 👁 para ver el detalle completo del pedido.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-white">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]">Orden</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Pago</TableHead>
                    <TableHead>Fecha / Hora</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-32 text-center text-neutral-500">
                        No hay pedidos activos en este momento.
                      </TableCell>
                    </TableRow>
                  ) : (
                    [...orders].reverse().map((order) => (
                      <TableRow key={order.id} className="group">
                        <TableCell>
                          <div className="font-bold text-primary flex items-center gap-2">
                            #{order.order_number}
                            {order.is_edited && (
                              <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300 text-[10px] px-1 py-0 h-4">
                                Editado
                              </Badge>
                            )}
                          </div>
                          <div className="text-[10px] text-neutral-400 mt-0.5">{formatSource(order.source)}</div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{order.customer_name}</div>
                          <div className="text-xs text-neutral-500">{order.phone}</div>
                        </TableCell>
                        <TableCell className="max-w-[200px]">
                          {order.items && order.items.length > 0 ? (
                            <div className="text-xs text-neutral-700 space-y-0.5">
                              {order.items.map((item) => (
                                <div key={`${order.id}-${item.product_id}`}>
                                  {item.quantity}x {item.product_name}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-neutral-500">Sin detalle</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-medium">{formatPaymentMethod(order.payment_method)}</div>
                          {order.payment_proof && (
                            <button
                              onClick={() => setProofModal(order.payment_proof!)}
                              className="text-[10px] text-blue-600 underline font-semibold mt-1 block hover:text-blue-800 transition-colors"
                            >
                              📎 Ver comprobante
                            </button>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-xs">
                            <div className="font-medium">{new Date(order.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                            <div className="text-neutral-500">{new Date(order.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{formatPrice(order.total)}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(order.status)} className={order.status === "Entregado" ? "bg-green-600 hover:bg-green-700 text-white" : ""}>
                            {order.status}
                          </Badge>
                          {order.status === "Cancelado" && order.cancellation_reason && (
                            <div className="text-[10px] text-red-600 mt-1 max-w-[100px] truncate" title={order.cancellation_reason}>
                              Motivo: {order.cancellation_reason}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center gap-2 justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-neutral-500 hover:text-primary"
                              title="Ver detalle"
                              onClick={() => setSelectedOrder(order)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Select 
                              value={order.status} 
                              onValueChange={(val) => {
                                if (val) handleStatusChange(order.id, val as OrderStatus);
                              }}
                              disabled={order.status === "Entregado" || order.status === "Cancelado"}
                            >
                              <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="Cambiar Estado" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Pendiente">Pendiente</SelectItem>
                                <SelectItem value="En Preparación">En Preparación</SelectItem>
                                <SelectItem value="En Camino">En Camino</SelectItem>
                                <SelectItem value="Entregado">Entregado</SelectItem>
                                <SelectItem value="Cancelado" className="text-red-500 focus:text-red-600">Cancelado</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* ── Order Detail Modal ─────────────────────────────────── */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4" onClick={() => setSelectedOrder(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="bg-neutral-900 text-white px-6 py-4 rounded-t-2xl flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Orden #{selectedOrder.order_number}</h2>
                <p className="text-neutral-400 text-xs">{formatSource(selectedOrder.source)}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="text-neutral-400 hover:text-white transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-5">
              {/* Customer Info */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-neutral-800 uppercase tracking-wider">Datos del Cliente</h3>
                <div className="bg-neutral-50 rounded-lg p-4 space-y-2 text-sm">
                  <div className="flex items-center gap-2"><span className="font-medium w-24">Nombre:</span> {selectedOrder.customer_name}</div>
                  <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-neutral-400" /><span className="font-medium w-20">Celular:</span> {selectedOrder.phone}</div>
                  <div className="flex items-start gap-2"><MapPin className="h-3.5 w-3.5 text-neutral-400 mt-0.5" /><span className="font-medium w-20 shrink-0">Dirección:</span> <span className="text-neutral-700">{selectedOrder.address}</span></div>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-neutral-800 uppercase tracking-wider">Productos</h3>
                <div className="bg-neutral-50 rounded-lg p-4 space-y-2">
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((item) => (
                      <div key={`detail-${selectedOrder.id}-${item.product_id}`} className="flex justify-between text-sm">
                        <span>{item.quantity}x {item.product_name}</span>
                        <span className="font-medium">{formatPrice(item.unit_price * item.quantity)}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-neutral-500">Sin detalle de productos</p>
                  )}
                  <div className="border-t pt-2 mt-2 flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span className="text-primary">{formatPrice(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>

              {/* Payment & Date */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-neutral-800 uppercase tracking-wider">Pago</h3>
                  <div className="bg-neutral-50 rounded-lg p-4 text-sm flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-neutral-400" />
                    <span className="font-medium">{formatPaymentMethod(selectedOrder.payment_method)}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-neutral-800 uppercase tracking-wider">Fecha y Hora</h3>
                  <div className="bg-neutral-50 rounded-lg p-4 text-sm space-y-1">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-3.5 w-3.5 text-neutral-400" />
                      {new Date(selectedOrder.created_at).toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-neutral-400" />
                      {new Date(selectedOrder.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Proof */}
              {selectedOrder.payment_proof && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-neutral-800 uppercase tracking-wider">Comprobante de Transferencia</h3>
                  <div className="bg-neutral-50 rounded-lg p-4">
                    <div className="relative w-full aspect-[3/4] max-h-[300px] rounded-lg overflow-hidden border border-neutral-200 cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setProofModal(selectedOrder.payment_proof!)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={selectedOrder.payment_proof} alt="Comprobante de pago" className="w-full h-full object-contain bg-white" />
                    </div>
                    <p className="text-[10px] text-neutral-500 mt-2 text-center">Haz clic en la imagen para ampliar</p>
                  </div>
                </div>
              )}

              {/* Status */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-neutral-800 uppercase tracking-wider">Estado</h3>
                <div className="flex items-center gap-3">
                  <Badge variant={getStatusBadgeVariant(selectedOrder.status)} className={selectedOrder.status === "Entregado" ? "bg-green-600 hover:bg-green-700 text-white text-sm px-3 py-1" : "text-sm px-3 py-1"}>
                    {selectedOrder.status}
                  </Badge>
                  {selectedOrder.estimated_time_minutes && (
                    <span className="text-xs text-neutral-500">⏱️ Estimado: ~{selectedOrder.estimated_time_minutes} min</span>
                  )}
                </div>
                {selectedOrder.status === "Cancelado" && selectedOrder.cancellation_reason && (
                  <p className="text-xs text-red-600 bg-red-50 p-2 rounded mt-1">Motivo: {selectedOrder.cancellation_reason}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Image Proof Fullscreen Modal ──────────────────────── */}
      {proofModal && (
        <div className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-4" onClick={() => setProofModal(null)}>
          <button className="absolute top-4 right-4 text-white hover:text-primary transition-colors z-10" onClick={() => setProofModal(null)}>
            <X className="h-8 w-8" />
          </button>
          <div className="max-w-3xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={proofModal} alt="Comprobante de pago ampliado" className="w-full h-full object-contain rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
}
