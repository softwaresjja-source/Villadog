"use client";

import { MessageCircle } from "lucide-react";

const BUSINESS_PHONE = "573052773009";

export function WhatsAppButton() {
  const message = encodeURIComponent("Hola Villa Dog, quiero hacer un pedido.");
  const href = `https://wa.me/${BUSINESS_PHONE}?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-lg transition hover:scale-105 hover:bg-green-600"
      aria-label="Contactar por WhatsApp"
    >
      <MessageCircle className="h-7 w-7" />
    </a>
  );
}
