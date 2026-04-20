/**
 * Villa Dog - WhatsApp Bot (OpenWA)
 * 
 * Ejecutar con: npm run bot
 * La primera vez mostrará un código QR en la terminal que debes
 * escanear con la app de WhatsApp del restaurante.
 * 
 * Flujo:
 *   1. Cliente dice "Hola" → Bot saluda + envía menú en texto
 *   2. Cliente escribe cantidades (ej: "2 perro sencillo, 1 hamburguesa doble")
 *   3. Bot confirma resumen → Pide datos (nombre, celular, dirección, método de pago)
 *   4. Si transferencia → Pide foto del comprobante
 *   5. Valida dirección con OSRM, calcula tiempo, crea la orden vía POST /api/orders
 *   6. Envía tiempo estimado al cliente
 */

import { create, Client, Message, decryptMedia } from "@open-wa/wa-automate";

// ─── Menu (Same as chatbotMenu.ts) ──────────────────────────────────
interface MenuItem {
  id: string;
  name: string;
  price: number;
  aliases: string[]; // lowercase keywords to match user messages
}

const MENU: MenuItem[] = [
  { id: "cb-1", name: "Perro Sencillo",          price: 3000,  aliases: ["perro sencillo", "perro simple", "perro basico"] },
  { id: "cb-2", name: "Perro Especial",          price: 4000,  aliases: ["perro especial"] },
  { id: "cb-3", name: "Perro Grande",            price: 5000,  aliases: ["perro grande"] },
  { id: "cb-4", name: "Hamburguesa Sencilla",    price: 4500,  aliases: ["hamburguesa sencilla", "hambur sencilla", "burger sencilla"] },
  { id: "cb-5", name: "Hamburguesa Doble Carne", price: 6500,  aliases: ["hamburguesa doble", "hambur doble", "doble carne"] },
  { id: "cb-6", name: "Hamburguesa Especial",    price: 6500,  aliases: ["hamburguesa especial", "hambur especial", "burger especial"] },
];

function formatCOP(n: number): string {
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
}

function buildMenuText(): string {
  let txt = "🌭🍔 *MENÚ VILLA DOG* 🍔🌭\n\n";
  MENU.forEach((item, i) => {
    txt += `${i + 1}. *${item.name}* — ${formatCOP(item.price)}\n`;
  });
  txt += "\n📝 Para pedir, escribe el *número* del producto y la *cantidad*.\n";
  txt += "Ejemplo: *\"2 perro sencillo, 1 hamburguesa doble\"*\n";
  txt += "O simplemente el número: *\"1\"* (pediremos 1 unidad).\n";
  txt += "\nTambién puedes escribir *\"menu\"* en cualquier momento para verlo de nuevo.";
  return txt;
}

// ─── Session state machine ──────────────────────────────────────────
type SessionStep =
  | "idle"            // hasn't started
  | "awaiting_order"  // menu was shown, waiting for order text
  | "confirm_order"   // showing summary, expecting YES/NO
  | "ask_name"
  | "ask_phone"
  | "ask_address"
  | "ask_payment"
  | "ask_proof"       // waiting for transfer screenshot
  | "processing";     // creating order via API

interface OrderItem { menuItem: MenuItem; quantity: number; }

interface Session {
  step: SessionStep;
  items: OrderItem[];
  comment: string;
  name: string;
  phone: string;
  address: string;
  paymentMethod: string;
  paymentProofBase64: string;
}

const sessions = new Map<string, Session>();

function getSession(chatId: string): Session {
  if (!sessions.has(chatId)) {
    sessions.set(chatId, {
      step: "idle",
      items: [],
      comment: "",
      name: "",
      phone: "",
      address: "",
      paymentMethod: "",
      paymentProofBase64: "",
    });
  }
  return sessions.get(chatId)!;
}

function resetSession(chatId: string) {
  sessions.delete(chatId);
}

// ─── Parse user order text ──────────────────────────────────────────
function parseOrder(text: string): OrderItem[] {
  const lower = text.toLowerCase().trim();
  const items: OrderItem[] = [];

  // Strategy 1: Try number-based ordering (e.g. "1", "2 y 4", "1,3,5")
  // Check if the text is mostly numbers/separators
  const numberTokens = lower.split(/[,\s\-y]+/).filter(Boolean);
  const allNumbers = numberTokens.every(t => /^\d+$/.test(t));

  if (allNumbers && numberTokens.length > 0) {
    for (const token of numberTokens) {
      const idx = parseInt(token) - 1;
      if (idx >= 0 && idx < MENU.length) {
        const existing = items.find(i => i.menuItem.id === MENU[idx].id);
        if (existing) existing.quantity++;
        else items.push({ menuItem: MENU[idx], quantity: 1 });
      }
    }
    return items;
  }

  // Strategy 2: Name-based (e.g. "2 perro sencillo, 1 hamburguesa doble")
  for (const menuItem of MENU) {
    for (const alias of menuItem.aliases) {
      // Look for patterns like "2 perro sencillo" or just "perro sencillo"
      const regex = new RegExp(`(\\d+)?\\s*${alias.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}`, "i");
      const match = lower.match(regex);
      if (match) {
        const qty = match[1] ? parseInt(match[1]) : 1;
        const existing = items.find(i => i.menuItem.id === menuItem.id);
        if (existing) existing.quantity += qty;
        else items.push({ menuItem, quantity: qty });
        break; // Don't match same item twice via different aliases
      }
    }
  }

  return items;
}

// ─── OSRM Routing (same logic as src/lib/routing.ts) ────────────────
const RESTAURANT_COORDS = "-75.875373,8.761009";
const PREP_TIME = 15;

async function calculateTime(address: string): Promise<{ valid: boolean; minutes: number; displayName?: string }> {
  try {
    const q = encodeURIComponent(`${address}, Montería, Córdoba, Colombia`);
    const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?q=${q}&format=jsonv2&limit=1`, {
      headers: { "User-Agent": "VillaDog-Bot/1.0" },
    });
    if (!geoRes.ok) return { valid: true, minutes: PREP_TIME + 20 };

    const geoData = await geoRes.json();
    if (!geoData || geoData.length === 0) return { valid: false, minutes: 0 };

    const { lon, lat, display_name, addresstype } = geoData[0];
    if (["city", "county", "state"].includes(addresstype)) return { valid: false, minutes: 0 };

    const osrmRes = await fetch(`https://router.project-osrm.org/route/v1/driving/${RESTAURANT_COORDS};${lon},${lat}?overview=false`);
    let travel = 20;
    if (osrmRes.ok) {
      const d = await osrmRes.json();
      if (d.code === "Ok" && d.routes.length > 0) travel = Math.ceil(d.routes[0].duration / 60);
    }
    if (travel < 5) travel = 5;
    if (travel > 60) travel = 60;

    return { valid: true, minutes: PREP_TIME + travel, displayName: display_name };
  } catch {
    return { valid: true, minutes: PREP_TIME + 20 };
  }
}

// ─── Create order via API ───────────────────────────────────────────
const API_BASE = process.env.API_BASE || "http://localhost:3000";

async function createOrder(session: Session, estimatedMinutes: number) {
  const total = session.items.reduce((sum, i) => sum + i.menuItem.price * i.quantity, 0);

  const payload = {
    customer_name: session.name,
    phone: session.phone,
    address: session.comment ? `${session.address} (${session.comment})` : session.address,
    total,
    delivery_fee: 0,
    payment_method: session.paymentMethod,
    source: "whatsapp",
    items: session.items.map(i => ({
      product_id: i.menuItem.id,
      product_name: i.menuItem.name,
      quantity: i.quantity,
      unit_price: i.menuItem.price,
    })),
    payment_proof: session.paymentProofBase64 || undefined,
    estimated_time_minutes: estimatedMinutes,
  };

  const res = await fetch(`${API_BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(`API Error: ${res.status}`);
  return (await res.json()) as { order: { order_number: number } };
}

// ─── Message handler ────────────────────────────────────────────────
async function handleMessage(client: Client, message: Message) {
  const chatId = message.from as any;
  const body = (message.body || "").trim();
  const lower = body.toLowerCase();
  const session = getSession(chatId);

  // Global reset commands
  if (["cancelar", "reiniciar", "salir"].includes(lower)) {
    resetSession(chatId);
    await client.sendText(chatId, "❌ Pedido cancelado. Escribe *Hola* para comenzar de nuevo.");
    return;
  }

  // Show menu anytime
  if (lower === "menu" || lower === "menú") {
    await client.sendText(chatId, buildMenuText());
    session.step = "awaiting_order";
    return;
  }

  switch (session.step) {
    // ── IDLE ─────────────────────────────────────────────
    case "idle": {
      await client.sendText(chatId, "🍔🌭 *¡Hola! Bienvenido a Villa Dog* 🍔🌭\nSabor urbano, calidad gourmet.\n\nTe envío nuestro menú para que escojas:");
      await client.sendText(chatId, buildMenuText());
      session.step = "awaiting_order";
      break;
    }

    // ── AWAITING ORDER ──────────────────────────────────
    case "awaiting_order": {
      const parsed = parseOrder(body);
      if (parsed.length === 0) {
        await client.sendText(chatId, "🤔 No logré entender tu pedido. Intenta escribir el *número* del producto.\n\nEjemplo: *\"1\"* para Perro Sencillo, o *\"2 perro especial, 1 hamburguesa doble\"*.\n\nEscribe *menu* para ver las opciones de nuevo.");
        return;
      }

      session.items = parsed;
      const total = parsed.reduce((s, i) => s + i.menuItem.price * i.quantity, 0);
      let summary = "📋 *Tu pedido sería:*\n\n";
      parsed.forEach(i => {
        summary += `• ${i.quantity}x ${i.menuItem.name} — ${formatCOP(i.menuItem.price * i.quantity)}\n`;
      });
      summary += `\n💰 *Total: ${formatCOP(total)}*\n\n`;
      summary += "¿Confirmas? Responde *SI* o *NO*.\n";
      summary += "_También puedes agregar un comentario (ej: \"SI, perro sin cebolla\")_";

      await client.sendText(chatId, summary);
      session.step = "confirm_order";
      break;
    }

    // ── CONFIRM ORDER ───────────────────────────────────
    case "confirm_order": {
      if (lower.startsWith("no")) {
        session.items = [];
        session.step = "awaiting_order";
        await client.sendText(chatId, "Ok, empecemos de nuevo. Escribe lo que deseas pedir o escribe *menu* para ver las opciones.");
        return;
      }
      if (lower.startsWith("si") || lower.startsWith("sí")) {
        // Extract possible comment after "si"
        const comment = body.replace(/^(s[ií]\s*,?\s*)/i, "").trim();
        if (comment && comment.toLowerCase() !== "si" && comment.toLowerCase() !== "sí") {
          session.comment = comment;
        }
        session.step = "ask_name";
        await client.sendText(chatId, "🎉 ¡Perfecto! Ahora necesito tus datos de envío.\n\n👤 ¿Cuál es tu *nombre completo*?");
        return;
      }
      await client.sendText(chatId, "Responde *SI* para confirmar o *NO* para cambiar el pedido.");
      break;
    }

    // ── ASK NAME ────────────────────────────────────────
    case "ask_name": {
      if (body.length < 2) {
        await client.sendText(chatId, "Por favor escribe un nombre válido.");
        return;
      }
      session.name = body;
      session.step = "ask_phone";
      await client.sendText(chatId, `Gracias, *${session.name}*.\n\n📱 ¿Cuál es tu *número de celular*? (10 dígitos)`);
      break;
    }

    // ── ASK PHONE ───────────────────────────────────────
    case "ask_phone": {
      const digits = body.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 10) {
        await client.sendText(chatId, "Ese número no parece válido. Escríbelo con 10 dígitos, ej: *3001234567*");
        return;
      }
      session.phone = digits;
      session.step = "ask_address";
      await client.sendText(chatId, "📍 ¿Cuál es tu *dirección* de entrega en Montería?\n\nEjemplo: *Cl 35 #15-51* o *Barrio El Recreo Mz3 Lt5*");
      break;
    }

    // ── ASK ADDRESS ─────────────────────────────────────
    case "ask_address": {
      if (body.length < 5) {
        await client.sendText(chatId, "Por favor escribe una dirección más detallada.");
        return;
      }
      session.address = body;
      session.step = "ask_payment";
      await client.sendText(chatId,
        "💳 ¿Cómo deseas pagar?\n\n" +
        "1️⃣ *Efectivo* (contra entrega)\n" +
        "2️⃣ *Nequi*\n" +
        "3️⃣ *Bancolombia*\n" +
        "4️⃣ *Datáfono* (contra entrega)\n\n" +
        "Responde con el *número* de tu opción."
      );
      break;
    }

    // ── ASK PAYMENT ─────────────────────────────────────
    case "ask_payment": {
      const payMap: Record<string, string> = {
        "1": "efectivo", "efectivo": "efectivo",
        "2": "nequi", "nequi": "nequi",
        "3": "bancolombia", "bancolombia": "bancolombia", "transferencia": "bancolombia",
        "4": "tarjeta", "datafono": "tarjeta", "datáfono": "tarjeta",
      };
      const method = payMap[lower];
      if (!method) {
        await client.sendText(chatId, "Selecciona del 1 al 4.\n1. Efectivo\n2. Nequi\n3. Bancolombia\n4. Datáfono");
        return;
      }

      session.paymentMethod = method;

      if (method === "nequi" || method === "bancolombia") {
        session.step = "ask_proof";
        await client.sendText(chatId, "📸 Por favor, *envía la captura/foto* del comprobante de la transferencia como imagen en este chat.");
      } else {
        // Proceed directly to processing
        session.step = "processing";
        await processOrder(client, chatId);
      }
      break;
    }

    // ── ASK PROOF (waiting for image) ───────────────────
    case "ask_proof": {
      // Check if message has media (image)
      if (message.mimetype && message.mimetype.startsWith("image")) {
        try {
          const mediaData = await decryptMedia(message);
          const base64 = `data:${message.mimetype};base64,${mediaData.toString("base64")}`;
          session.paymentProofBase64 = base64;
          await client.sendText(chatId, "✅ *Comprobante recibido.* Procesando tu pedido...");
          session.step = "processing";
          await processOrder(client, chatId);
        } catch (err) {
          console.error("Error decrypting media:", err);
          await client.sendText(chatId, "No pude leer la imagen. Intenta enviarla de nuevo como foto (no como documento).");
        }
      } else {
        await client.sendText(chatId, "Necesito que envíes una *imagen* del comprobante de pago (foto o captura de pantalla). 📸");
      }
      break;
    }

    // ── PROCESSING (should not receive messages here, but handle gracefully) ──
    case "processing": {
      await client.sendText(chatId, "⏳ Tu pedido ya está siendo procesado. Espera un momento...");
      break;
    }
  }
}

// ─── Process final order ────────────────────────────────────────────
async function processOrder(client: Client, chatId: any) {
  const session = getSession(chatId);

  try {
    // Validate address with OSRM
    await client.sendText(chatId, "🗺️ Validando tu dirección y calculando tiempo de entrega...");
    const routing = await calculateTime(session.address);

    if (!routing.valid) {
      session.step = "ask_address";
      await client.sendText(chatId, "❌ No pudimos ubicar esa dirección en Montería. Por favor escríbela de nuevo más específica.\n\nEjemplo: *Cl 35 #15-51*");
      return;
    }

    // Create the order via our own API
    const result = await createOrder(session, routing.minutes);

    const total = session.items.reduce((s, i) => s + i.menuItem.price * i.quantity, 0);
    let receipt = "════════════════════\n";
    receipt += "🍔🍟 *VILLA DOG - PEDIDO CONFIRMADO* 🍔🍟\n";
    receipt += "════════════════════\n\n";
    receipt += `📋 *Orden #${result.order.order_number}*\n\n`;
    session.items.forEach(i => {
      receipt += `  • ${i.quantity}x ${i.menuItem.name} — ${formatCOP(i.menuItem.price * i.quantity)}\n`;
    });
    if (session.comment) receipt += `\n  📝 _${session.comment}_\n`;
    receipt += `\n💰 *Total: ${formatCOP(total)}*\n`;
    receipt += `💳 Pago: *${session.paymentMethod.charAt(0).toUpperCase() + session.paymentMethod.slice(1)}*\n`;
    receipt += `📍 ${session.address}\n`;
    receipt += `🕐 *Tiempo estimado: ~${routing.minutes} minutos*\n\n`;
    receipt += "════════════════════\n";
    receipt += "¡Gracias por tu pedido! 🎉\n";
    receipt += "Escribe *Hola* para hacer otro pedido.";

    await client.sendText(chatId, receipt);
  } catch (err) {
    console.error("Error processing order:", err);
    await client.sendText(chatId, "😔 Hubo un error creando tu pedido. Intenta de nuevo escribiendo *Hola*.");
  }

  // Reset session for future orders
  resetSession(chatId);
}

// ─── Boot ───────────────────────────────────────────────────────────
async function start() {
  console.log("🍔🍟 Villa Dog WhatsApp Bot - Iniciando...\n");

  const client = await create({
    sessionId: "villadog",
    qrTimeout: 0,  // wait indefinitely for QR scan
    multiDevice: true,
    headless: false, // Disabling headless prevents TargetCloseError in Windows
    useChrome: true,
    logConsole: false,
    popup: false,
    disableSpins: true,
  });

  console.log("✅ Sesión de WhatsApp conectada exitosamente.\n");
  console.log("El bot está escuchando mensajes. Envía 'Hola' desde otro teléfono para probarlo.\n");

  client.onMessage(async (message: Message) => {
    // Only handle private chats, not groups
    if (message.isGroupMsg) return;
    // Don't respond to status updates or own messages
    if ((message.from as string) === "status@broadcast") return;

    try {
      await handleMessage(client, message);
    } catch (err) {
      console.error(`Error handling message from ${message.from}:`, err);
    }
  });
}

start().catch((err) => {
  console.error("Fatal error starting bot:", err);
  process.exit(1);
});
