/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html","./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#003c56", // azul ETY
          sand:    "#f2e6da", // beige cálido
          fog:     "#e6e5e5", // gris claro
          white:   "#ffffff"
        }
      },
      fontFamily: {
        heading: ["Raleway", "system-ui", "sans-serif"],
        body:    ["Poppins", "system-ui", "sans-serif"]
      },
      boxShadow: {
        card: "0 6px 20px rgba(0,0,0,0.06)"
      }
    }
  },
  plugins: []
}