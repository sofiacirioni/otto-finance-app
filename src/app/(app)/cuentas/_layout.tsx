import { Stack } from 'expo-router';

/** Listado, alta y edición de cuentas: se apilan encima de las pestañas. */
export default function AccountsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
