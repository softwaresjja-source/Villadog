"use client";

import { useState } from "react";
import Image from "next/image";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard } from "@/components/ProductCard";
import { MOCK_PRODUCTS } from "@/data/mockDb";
import { Category } from "@/types/database";
import { Button } from "@/components/ui/button";
import { ArrowDown, Flame } from "lucide-react";

const CATEGORIES: { label: string; value: Category | "Todos" }[] = [
  { label: "Todos", value: "Todos" },
  { label: "Perros Calientes", value: "Perros Calientes" },
  { label: "Hamburguesas", value: "Hamburguesas" },
  { label: "Combos", value: "Combos" },
  { label: "Bebidas", value: "Bebidas" },
];

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<Category | "Todos">("Todos");

  const filteredProducts = activeCategory === "Todos" 
    ? MOCK_PRODUCTS 
    : MOCK_PRODUCTS.filter(p => p.category === activeCategory);

  return (
    <>
      <Navbar />
      
      <main className="flex-1 bg-background">
        {/* HERO SECTION */}
        <section className="relative w-full overflow-hidden bg-neutral-900 pt-16 pb-24 lg:pt-32 lg:pb-40">
          <div className="absolute inset-0 opacity-40">
            <Image 
              src="https://images.unsplash.com/photo-1599507593499-a3f7d1d942bd?q=80&w=2070&auto=format&fit=crop"
              alt="Gourmet Hot Dog Background"
              fill
              className="object-cover object-center"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-neutral-900/80 to-transparent" />
          </div>

          <div className="container relative z-10 mx-auto px-4 text-center">
            <div className="mb-6 flex justify-center">
              <span className="inline-flex items-center rounded-full bg-secondary/20 px-3 py-1 text-sm font-semibold text-secondary backdrop-blur-sm border border-secondary/30">
                <Flame className="mr-2 h-4 w-4" /> La mejor calidad de la ciudad
              </span>
            </div>
            
            <h1 className="mx-auto max-w-4xl text-5xl font-extrabold tracking-tight text-white sm:text-6xl md:text-7xl">
              Sabor Urbano, <br className="hidden sm:block" /> 
              <span className="text-secondary drop-shadow-sm">Calidad Gourmet.</span>
            </h1>
            
            <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-300 md:text-xl">
              Descubre una experiencia gastronómica única con ingredientes premium, pan artesanal y un sabor inolvidable en cada mordisco.
            </p>
            
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Button size="lg" className="h-14 font-bold text-lg px-8 rounded-full shadow-lg hover:shadow-primary/25 transition-all" onClick={() => window.location.href = '#menu'}>
                Hacer un Pedido
              </Button>
            </div>
          </div>
        </section>

        {/* MENU SECTION */}
        <section id="menu" className="py-20">
          <div className="container mx-auto px-4">
            
            <div className="mb-12 text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Nuestro Menú</h2>
              <div className="mt-4 mx-auto h-1 w-20 bg-primary rounded-full" />
            </div>

            {/* Filter Categories */}
            <div className="mb-12 flex flex-wrap items-center justify-center gap-2 md:gap-4 scrollbar-hide overflow-x-auto pb-4">
              {CATEGORIES.map((cat) => (
                <Button
                  key={cat.value}
                  variant={activeCategory === cat.value ? "default" : "outline"}
                  onClick={() => setActiveCategory(cat.value)}
                  className={`rounded-full px-6 transition-all ${
                    activeCategory === cat.value 
                      ? "shadow-md" 
                      : "hover:bg-neutral-100"
                  }`}
                >
                  {cat.label}
                </Button>
              ))}
            </div>

            {/* Product Grid */}
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="text-center py-20 text-neutral-500 font-medium">
                No hay productos disponibles en esta categoría.
              </div>
            )}
            
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}
