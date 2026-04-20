"use client";

import Link from "next/link";
import Image from "next/image";
import { ShoppingCart } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { Button } from "./ui/button";

export function Navbar() {
  const items = useCartStore((state) => state.items);
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="relative w-10 h-10 mr-3 rounded-full overflow-hidden border-2 border-primary/20">
            <Image 
              src="/logo2.png" 
              alt="Logo" 
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <span className="text-xl font-bold tracking-tight text-primary hidden sm:block">
            Villa <span className="text-secondary">Dog</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link href="/#menu" className="transition-colors hover:text-primary">
            Menú
          </Link>
          <Link href="/#combos" className="transition-colors hover:text-primary">
            Combos Promocionales
          </Link>
        </nav>

        {/* Cart */}
        <div className="flex items-center">
          <Link href="/checkout">
            <Button variant="ghost" size="icon" className="relative hover:bg-neutral-100">
              <ShoppingCart className="h-6 w-6" />
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {itemCount}
                </span>
              )}
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
