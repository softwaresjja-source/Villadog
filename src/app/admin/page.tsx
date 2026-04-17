"use client";

import { useEffect, useState } from "react";
import { OrderStatus } from "@/types/database";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/utils";
import { Clock, DollarSign, Package, LayoutDashboard, Lock, User, Key } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";
import { fetchOrders, patchOrderStatus } from "@frontend/ordersApi";
import { OrderWithItems } from "@/types/orderApi";
import Link from "next/link";

export default function AdminDashboard() {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem("adminAuth") === "true"
  );
  
  // Login State
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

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

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === "adminv" && password === "123456") {
      setIsAuthenticated(true);
      sessionStorage.setItem("adminAuth", "true");
      toast.success("Bienvenido al Panel de Control");
    } else {
      toast.error("Credenciales incorrectas");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("adminAuth");
    toast.info("Sesión cerrada");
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

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col min-h-screen bg-neutral-900 justify-center items-center p-4">
        <Card className="w-full max-w-md shadow-2xl border-none">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto bg-primary/20 p-3 rounded-full w-16 h-16 flex items-center justify-center mb-4">
              <Lock className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold">Acceso Administrativo</CardTitle>
            <CardDescription>Ingresa tus credenciales para administrar pedidos</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <div className="relative">
                  <User className="absolute left-3 top-3 h-5 w-5 text-neutral-400" />
                  <Input 
                    placeholder="Usuario" 
                    className="pl-10 h-12" 
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2 mb-6">
                <div className="relative">
                  <Key className="absolute left-3 top-3 h-5 w-5 text-neutral-400" />
                  <Input 
                    type="password" 
                    placeholder="Contraseña" 
                    className="pl-10 h-12" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full h-12 text-lg font-bold">
                Entrar al Sistema
              </Button>
            </form>
          </CardContent>
        </Card>
        <p className="mt-8 text-neutral-500 text-sm">
          <Link href="/" className="hover:text-primary transition-colors hover:underline">Volver a la tienda</Link>
        </p>
      </div>
    );
  }

  // Calculate Metrics
  const totalRevenue = orders.filter(o => o.status !== "Pendiente").reduce((acc, order) => acc + order.total, 0);
  const pendingOrders = orders.filter(o => o.status === "Pendiente").length;
  const averageTime = "24 min";

  return (
    <div className="flex flex-col min-h-screen bg-neutral-50/50">
      {/* Simplified Admin Navbar */}
      <header className="sticky top-0 z-50 w-full border-b bg-neutral-900 border-b-neutral-800">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-neutral-700">
              <Image src="/logo2.png" alt="Logo" fill className="object-cover" />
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
              <CardTitle className="text-sm font-medium text-neutral-500">Tiempo Promedio</CardTitle>
              <Clock className="h-4 w-4 text-neutral-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{averageTime}</div>
              <p className="text-xs text-neutral-500">Preparación y despacho</p>
            </CardContent>
          </Card>
        </div>

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle>Últimos Pedidos</CardTitle>
            <CardDescription>Visualización en tiempo real de las órdenes entrantes.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border bg-white">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">Orden</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-neutral-500">
                        No hay pedidos activos en este momento.
                      </TableCell>
                    </TableRow>
                  ) : (
                    [...orders].reverse().map((order) => (
                      <TableRow key={order.id}>
                        <TableCell>
                          <div className="font-bold text-primary flex items-center gap-2">
                            #{order.order_number}
                            {order.is_edited && (
                              <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300 text-[10px] px-1 py-0 h-4">
                                Editado
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{order.customer_name}</div>
                          <div className="text-xs text-neutral-500">{order.phone}</div>
                          {order.payment_proof && (
                             <a href={order.payment_proof} target="_blank" rel="noreferrer" className="text-[10px] text-blue-600 underline font-semibold mt-1 block">Ver Comprobante</a>
                          )}
                        </TableCell>
                        <TableCell className="max-w-[260px]">
                          {order.items && order.items.length > 0 ? (
                            <div className="text-xs text-neutral-700 space-y-1">
                              {order.items.map((item) => (
                                <div key={`${order.id}-${item.product_id}`}>
                                  {item.quantity}x {item.product_name}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-neutral-500">Pedido cargado sin detalle</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {new Date(order.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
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
                          <Select 
                            value={order.status} 
                            onValueChange={(val) => {
                              if (val) handleStatusChange(order.id, val as OrderStatus);
                            }}
                            disabled={order.status === "Entregado" || order.status === "Cancelado"}
                          >
                            <SelectTrigger className="w-[160px] ml-auto">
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
    </div>
  );
}
