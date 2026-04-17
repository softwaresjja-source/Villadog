"use client";

import Image from "next/image";
import { Product } from "@/types/database";
import { useCartStore } from "@/store/cartStore";
import { formatPrice } from "@/lib/utils";
import { CopyPlus, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { toast } from "sonner";
import { Badge } from "./ui/badge";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);

  const handleAddToCart = () => {
    addItem(product);
    toast.success(`${product.name} agregado al carrito`, {
      description: "¡Excelente elección!",
      action: {
        label: "Ver Carrito",
        onClick: () => window.location.href = "/checkout",
      },
    });
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all hover:shadow-xl hover:-translate-y-1 border border-neutral-100">
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image
          src={product.image_url}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute top-4 left-4">
          <Badge variant="secondary" className="font-semibold text-xs py-1 px-3 bg-white/90 text-neutral-900 border-none backdrop-blur-sm shadow-sm">
            {product.category}
          </Badge>
        </div>
      </div>
      
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-start justify-between gap-4">
          <h3 className="font-bold text-lg leading-tight text-neutral-900">
            {product.name}
          </h3>
          <span className="shrink-0 font-bold text-primary">
            {formatPrice(product.price)}
          </span>
        </div>
        
        <p className="mb-6 flex-1 text-sm text-neutral-500 line-clamp-3">
          {product.description}
        </p>
        
        <Button 
          onClick={handleAddToCart}
          className="w-full font-bold shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
        >
          <Plus className="mr-2 h-4 w-4" />
          Agregar
        </Button>
      </div>
    </div>
  );
}
