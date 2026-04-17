"use client";

import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Home } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  return (
    <div className="flex-1 flex items-center justify-center py-20 px-4">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl text-center border border-neutral-100">
        <div className="mx-auto w-24 h-24 bg-green-100 text-green-500 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-12 h-12" />
        </div>
        
        <h1 className="text-3xl font-extrabold mb-2 text-neutral-900">¡Pedido Recibido!</h1>
        <p className="text-neutral-500 mb-6">
          Tu pedido está siendo preparado con dedicación y los mejores ingredientes.
        </p>
        
        {orderId && (
          <div className="bg-neutral-50 rounded-xl p-4 mb-8 border border-neutral-100">
            <p className="text-sm text-neutral-500 font-medium mb-1">Número de Orden</p>
            <p className="text-2xl font-black text-primary">#{orderId}</p>
          </div>
        )}
        
        <Button onClick={() => window.location.href = "/"} className="w-full h-14 text-lg rounded-full font-bold flex items-center justify-center">
          <Home className="mr-2 h-5 w-5" />
          Volver al Inicio
        </Button>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />
      <Suspense fallback={<div className="flex-1 flex items-center justify-center">Cargando...</div>}>
        <SuccessContent />
      </Suspense>
      <Footer />
    </div>
  );
}
