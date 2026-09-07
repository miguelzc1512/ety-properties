# 🏢 ETY Properties

¡Bienvenido al repositorio de **ETY Properties**! Esta es una plataforma web moderna para la gestión, catálogo e inmobiliaria digital, permitiendo la búsqueda, filtrado, detalle de propiedades, simulación visual y generación de fichas técnicas en PDF.

---

## 🚀 Stack Tecnológico

- **Frontend Core:** [React 19](https://react.dev/) + JavaScript (ES Modules)
- **Build Tool:** [Vite 7](https://vitejs.dev/)
- **Estilos:** [Tailwind CSS 3](https://tailwindcss.com/) + [Headless UI](https://headlessui.com/)
- **Enrutado:** [React Router v7](https://reactrouter.com/)
- **Backend & BaaS:** [Firebase](https://firebase.google.com/) (Auth, Firestore, Cloud Storage, Functions, Admin SDK)
- **Geolocalización & Mapas:** [Google Maps JavaScript API](https://developers.google.com/maps) (`@react-google-maps/api`)
- **Documentación & Reportes:** [jsPDF](https://github.com/parallax/jsPDF) + `jspdf-autotable` para exportación de fichas y contratos.
- **Gráficos & Carruseles:** [Recharts](https://recharts.org/) y [Embla Carousel](https://www.embla-carousel.com/) / [Swiper](https://swiperjs.com/)

---

## 🛠️ Requisitos Previos

Antes de comenzar, asegúrate de tener instalado en tu equipo:
- **Node.js:** Versión 18.x o 20.x+
- **Gestor de paquetes:** `npm` (incluido con Node.js)
- **Git**

---

## 📥 Instalación y Configuración Paso a Paso

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/miguelzc1512/ety-properties.git
   cd ety-properties
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar Variables de Entorno (`.env.local`):**
   Crea un archivo llamado `.env.local` en la raíz del proyecto basándote en la siguiente estructura:

   ```env
   VITE_FIREBASE_API_KEY=tu_api_key
   VITE_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=tu_proyecto_id
   VITE_FIREBASE_STORAGE_BUCKET=tu_proyecto.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
   VITE_FIREBASE_APP_ID=tu_app_id
   VITE_GOOGLE_MAPS_API_KEY=tu_google_maps_key
   ```

---

## 💻 Comandos de Desarrollo

- **Iniciar servidor de desarrollo:**
  ```bash
  npm run dev
  ```
  La aplicación estará disponible en `http://localhost:5173`.

- **Compilar para producción:**
  ```bash
  npm run build
  ```
  Los archivos optimizados se generarán en la carpeta `dist/`.

- **Previsualizar la build de producción:**
  ```bash
  npm run preview
  ```

---

## 📦 Estructura del Proyecto

```text
ety-properties/
├── src/
│   ├── assets/       # Recursos estáticos (imágenes, logos, íconos)
│   ├── components/   # Componentes UI reutilizables (Navbar, Cards, Modales)
│   ├── context/      # Contextos globales (Auth, Estado de búsqueda)
│   ├── hooks/        # Hooks personalizados
│   ├── lib/          # Servicios y configuración (Firebase, Google Maps)
│   ├── pages/        # Páginas de la aplicación (Home, Propiedades, Detalle, Admin)
│   ├── routes/       # Definición de rutas principales
│   └── utils/        # Funciones auxiliares y formateadores
├── firebase.json     # Configuración de despliegue de Firebase Hosting
└── vite.config.js    # Configuración del bundler Vite
```

---

## 📝 Despliegue en Firebase Hosting

Para desplegar la aplicación en Firebase:
```bash
npx firebase-tools deploy --only hosting
```

---
*Desarrollado para ETY Properties*
