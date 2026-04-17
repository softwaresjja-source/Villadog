import Image from "next/image";

export function Footer() {
  return (
    <footer className="w-full bg-neutral-900 border-t border-neutral-800 text-neutral-400 py-12 mt-auto">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="relative w-10 h-10 rounded-full overflow-hidden border border-neutral-700">
              <Image src="/logo.jpg" alt="Logo" fill className="object-cover" />
            </div>
            <h3 className="text-xl font-bold tracking-tight text-white">
              Villa <span className="text-secondary">Dog</span>
            </h3>
          </div>
          <p className="max-w-xs text-sm leading-relaxed">
            Sabor Urbano, Calidad Gourmet. Los mejores perros calientes y hamburguesas artesanales de Colombia, llevados directamente a tu puerta.
          </p>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-4">Enlaces</h4>
          <ul className="space-y-2 text-sm">
            <li><a href="/" className="hover:text-primary transition-colors">Menú</a></li>
            <li><a href="/checkout" className="hover:text-primary transition-colors">Carrito</a></li>
            <li><a href="#" className="hover:text-primary transition-colors">Términos y Condiciones</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-4">Contacto</h4>
          <ul className="space-y-2 text-sm">
            <li>Bogotá, Colombia</li>
            <li>Tel: +57 320 123 4567</li>
            <li>Email: pedidos@villadog.co</li>
          </ul>
        </div>
      </div>
      <div className="container mx-auto px-4 mt-8 pt-8 border-t border-neutral-800 text-sm text-center">
        © {new Date().getFullYear()} Villa Dog. Todos los derechos reservados.
      </div>
    </footer>
  );
}
