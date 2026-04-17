import { Order, OrderItem, Product } from "../types/database";

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "p1",
    name: "Perro Sencillo",
    category: "Perros Calientes",
    description: "Perro clásico Villa Dog.",
    price: 3000,
    image_url: "/perro_sencillo.png",
  },
  {
    id: "p2",
    name: "Perro Especial",
    category: "Perros Calientes",
    description: "Perro especial con ingredientes adicionales.",
    price: 4000,
    image_url: "/perro_especial.png",
  },
  {
    id: "p3",
    name: "Perro Grande",
    category: "Perros Calientes",
    description: "Perro grande para mayor antojo.",
    price: 5000,
    image_url: "/perro_grande.png",
  },
  {
    id: "p4",
    name: "Hamburguesa Sencilla",
    category: "Hamburguesas",
    description: "Hamburguesa sencilla de la casa.",
    price: 4500,
    image_url: "/hambur_sencilla.png",
  },
  {
    id: "p5",
    name: "Hamburguesa Doble Carne",
    category: "Hamburguesas",
    description: "Hamburguesa de doble carne.",
    price: 6500,
    image_url: "/hambur_doble.png",
  },
  {
    id: "p6",
    name: "Hamburguesa Especial",
    category: "Hamburguesas",
    description: "Hamburguesa especial Villa Dog.",
    price: 6500,
    image_url: "/hambur_especial.png",
  }
];

// Mock database arrays to simulate backend
export const mockOrders: Order[] = [];
export const mockOrderItems: OrderItem[] = [];

// Simple API mock functions
export const submitOrderMock = async (orderData: Omit<Order, "id" | "order_number" | "created_at" | "status">, items: Omit<OrderItem, "id" | "order_id">[]) => {
  const newOrder: Order = {
    ...orderData,
    id: Math.random().toString(36).substring(7),
    order_number: mockOrders.length + 1001,
    status: "Pendiente",
    created_at: new Date().toISOString(),
  };

  mockOrders.push(newOrder);

  items.forEach(item => {
    mockOrderItems.push({
      ...item,
      id: Math.random().toString(36).substring(7),
      order_id: newOrder.id
    });
  });

  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));

  return newOrder;
};

// Global object to help Admin dashboard track changes in a hot-reloaded environment
if (typeof window !== "undefined") {
  (window as any).mockOrders = mockOrders;
}
