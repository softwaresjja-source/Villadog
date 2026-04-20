"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export function ActiveOrderWatcher() {
  const pathname = usePathname();

  useEffect(() => {
    // Si entra al admin, limpiamos el tracker para que cuando regrese al inicio vuelva a saltar
    if (pathname.startsWith("/Villadog-1234")) {
      sessionStorage.removeItem("villaDog_alertShown");
      return;
    }

    // No molestar en la página de éxito donde ya sale grande
    if (pathname === "/checkout/success") return;

    // Solo mostrar en la raíz o checkout
    if (sessionStorage.getItem("villaDog_alertShown")) return;

    const lastOrderTime = localStorage.getItem('villaDog_lastOrderTime');
    const lastOrderEstimated = localStorage.getItem('villaDog_lastOrderEstimated');

    if (lastOrderTime && lastOrderEstimated) {
      sessionStorage.setItem("villaDog_alertShown", "true");
      
      const estimatedMins = parseInt(lastOrderEstimated);
      const timePassedMs = Date.now() - parseInt(lastOrderTime);
      const timePassedMins = Math.floor(timePassedMs / (1000 * 60));
      
      const remainingMins = estimatedMins - timePassedMins;

      if (remainingMins > 0) {
        MySwal.fire({
          title: '¡Aviso de Pedido Activo!',
          html: `Tienes un pedido en marcha que llegará en aprox. <b><span style="color:#16a34a;font-size:1.2em;">${remainingMins} minutos</span></b>.`,
          icon: 'info',
          confirmButtonText: 'Genial',
          confirmButtonColor: '#16a34a'
        });
      } else if (remainingMins <= 0 && remainingMins > -30) {
        MySwal.fire({
          title: '¡Tu pedido debe estar llegando!',
          text: `El tiempo estimado se ha cumplido. Nuestro repartidor está muy cerca de tu ubicación.`,
          icon: 'success',
          confirmButtonColor: '#16a34a'
        });
      } else {
        localStorage.removeItem('villaDog_lastOrderId');
        localStorage.removeItem('villaDog_lastOrderTime');
        localStorage.removeItem('villaDog_lastOrderEstimated');
      }
    }
  }, [pathname]);

  return null;
}
