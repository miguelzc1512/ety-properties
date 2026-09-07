// src/components/TestimonialsCarousel.jsx
import { useMemo, useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Keyboard, Autoplay, A11y } from "swiper/modules";
import { useLang } from "../context/LangContext.jsx";

import "swiper/css";
import "swiper/css/pagination";

/* ========================= Textos ES / EN ========================= */
const I18N = {
  when: {
    recentMonth: { es: "Hace 1 mes", en: "1 month ago" },
    twoMonths:   { es: "Hace 2 meses", en: "2 months ago" },
    fourMonths:  { es: "Hace 4 meses", en: "4 months ago" },
    sixMonths:   { es: "Hace 6 meses", en: "6 months ago" },
    threeWeeks:  { es: "Hace 3 semanas", en: "3 weeks ago" },
  },
  labels: {
    prev: { es: "Anterior", en: "Previous" },
    next: { es: "Siguiente", en: "Next" },
  },
  // Reseñas (nombres y rating son iguales en ambos idiomas)
  reviews: [
    {
      name: "Antonio Kuri",
      whenKey: "twoMonths",
      rating: 5,
      text: {
        es: "“Encontré la casa de mis sueños gracias a ETY Properties. El proceso fue fácil y el equipo siempre estuvo dispuesto a ayudar.”",
        en: "“I found the home of my dreams thanks to ETY Properties. The process was easy and the team was always ready to help.”",
      },
    },
    {
      name: "Michelle Villalvazo",
      whenKey: "fourMonths",
      rating: 4,
      text: {
        es: "El servicio fue bueno, aunque hubo algunos retrasos en la documentación. En general, quedé satisfecha con la compra.",
        en: "The service was good, although there were some delays with the paperwork. Overall, I'm satisfied with the purchase.",
      },
    },
    {
      name: "Andrea Martínez",
      whenKey: "sixMonths",
      rating: 5,
      text: {
        es: "Excelente experiencia. El agente fue muy profesional y me guió en cada paso. Recomiendo ampliamente a ETY Properties.",
        en: "Excellent experience. The agent was very professional and guided me every step of the way. I highly recommend ETY Properties.",
      },
    },
    {
      name: "Fernando Landa",
      whenKey: "recentMonth",
      rating: 5,
      text: {
        es: "Proceso ágil y muy buena asesoría. Encontramos justo lo que buscábamos dentro de nuestro presupuesto.",
        en: "Fast process and great advice. We found exactly what we were looking for within our budget.",
      },
    },
    {
      name: "Jaime Chavez",
      whenKey: "threeWeeks",
      rating: 5,
      text: {
        es: "La atención fue de primera. Me acompañaron desde el primer contacto hasta la firma.",
        en: "Top-notch attention. They supported me from the first contact through closing.",
      },
    },
  ],
};

export default function TestimonialsCarousel() {
  const { lang } = useLang(); // "es" | "en"
  const swiperRef = useRef(null);
  const containerRef = useRef(null);

  // Deriva los slides según idioma
  const slides = useMemo(() => {
    return I18N.reviews.map((r) => ({
      name: r.name,
      rating: r.rating,
      when: I18N.when[r.whenKey][lang],
      text: r.text[lang],
    }));
  }, [lang]);

  return (
    <div ref={containerRef} className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Swiper
        modules={[Pagination, Keyboard, Autoplay, A11y]}
        loop
        keyboard={{ enabled: true }}
        autoplay={{ delay: 3500, disableOnInteraction: false, pauseOnMouseEnter: true }}
        centeredSlides
        spaceBetween={24}
        slidesPerView={1.05}
        breakpoints={{
          640:  { slidesPerView: 1.2, centeredSlides: true },
          768:  { slidesPerView: 2,   centeredSlides: true },
          1024: { slidesPerView: 3,   centeredSlides: false, spaceBetween: 24 },
        }}
        // Paginación scopeada a este componente
        onBeforeInit={(swiper) => {
          const el = containerRef.current?.querySelector(".testi-dots");
          swiper.params.pagination = { ...swiper.params.pagination, el, clickable: true };
        }}
        onSwiper={(swiper) => (swiperRef.current = swiper)}
        className="!pb-2 !overflow-hidden"
        style={{ overflow: "hidden" }}
      >
        {slides.map((t, i) => (
          <SwiperSlide key={`${t.name}-${i}`} className="!h-auto">
            <article className="h-full rounded-xl border border-gray-100 bg-white p-6 shadow-md">
              <div className="flex items-start gap-5">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                  <span className="material-symbols-outlined text-3xl">account_circle</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-x-3">
                    <h3 className="truncate text-base font-semibold text-gray-900">{t.name}</h3>
                    <div className="flex text-yellow-400">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <span key={j} className={`material-symbols-outlined text-sm ${j < t.rating ? "" : "text-gray-300"}`}>star</span>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">{t.when}</p>
                  <p className="mt-2 text-sm leading-relaxed text-gray-700">{t.text}</p>
                </div>
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Controles scoped a ESTE carrusel */}
      <div className="mt-4 flex w-full items-center justify-center gap-4">
        <button
          onClick={() => swiperRef.current?.slidePrev()}
          aria-label={I18N.labels.prev[lang]}
          className="btn-circle"
        >
          <span className="material-symbols-outlined btn-icon">chevron_left</span>
        </button>

        <div className="testi-dots flex items-center justify-center gap-3" />

        <button
          onClick={() => swiperRef.current?.slideNext()}
          aria-label={I18N.labels.next[lang]}
          className="btn-circle"
        >
          <span className="material-symbols-outlined btn-icon">chevron_right</span>
        </button>
      </div>

      <style>{`
        /* Tarjeta activa */
        .swiper-slide-active > article {
          transform: scale(1.02);
          box-shadow: 0 6px 18px rgba(2, 132, 199, 0.08);
          outline: 1px solid rgba(2, 132, 199, 0.10);
        }
        /* Dots personalizados */
        .testi-dots .swiper-pagination-bullet {
          width: 10px;
          height: 10px;
          background: #cbd5e1;
          opacity: 1;
          border-radius: 9999px;
          transition: all .2s ease;
        }
        .testi-dots .swiper-pagination-bullet-active {
          width: 28px;
          background: rgb(2,132,199);
          border-radius: 9999px;
        }
      `}</style>
    </div>
  );
}