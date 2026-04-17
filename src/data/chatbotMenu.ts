export interface ChatbotMenuItem {
  id: string;
  name: string;
  price: number;
  image_url: string;
}

export const CHATBOT_MENU: ChatbotMenuItem[] = [
  { id: "cb-1", name: "Perro Sencillo", price: 3000, image_url: "/perro_sencillo.png" },
  { id: "cb-2", name: "Perro Especial", price: 4000, image_url: "/perro_especial.png" },
  { id: "cb-3", name: "Perro Grande", price: 5000, image_url: "/perro_grande.png" },
  { id: "cb-4", name: "Hamburguesa Sencilla", price: 4500, image_url: "/hambur_sencilla.png" },
  { id: "cb-5", name: "Hamburguesa Doble Carne", price: 6500, image_url: "/hambur_doble.png" },
  { id: "cb-6", name: "Hamburguesa Especial", price: 6500, image_url: "/hambur_especial.png" },
];
