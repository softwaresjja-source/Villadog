"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, User, Key } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === "adminv" && password === "123456") {
      // Inyectar cookie real para que el middleware la intercepte
      // Seguridad básica de sesión de 24 horas
      document.cookie = "admin_token=auth_valid; path=/; max-age=86400; samesite=strict";
      toast.success("Bienvenido al Panel de Control");
      router.push("/Villadog-1234");
    } else {
      toast.error("Credenciales incorrectas");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-neutral-900 justify-center items-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-none">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto bg-primary/20 p-3 rounded-full w-16 h-16 flex items-center justify-center mb-4">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">Acceso Administrativo Seguro</CardTitle>
          <CardDescription>Ingresa tus credenciales para entrar al dashboard privado</CardDescription>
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
        <Link href="/" className="hover:text-primary transition-colors hover:underline">Volver a la tienda pública</Link>
      </p>
    </div>
  );
}
