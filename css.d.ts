// Import de CSS como efecto secundario (`import '@/global.css'` en el layout raíz).
// Expo lo declara en `expo/types`, pero ese tipo llega por expo-env.d.ts, que se genera al
// arrancar Expo y está en .gitignore: en CI no existe. Ver la guía de TypeScript de NativeWind v5.
declare module '*.css';
