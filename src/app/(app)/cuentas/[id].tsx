import { Redirect, useLocalSearchParams } from 'expo-router';
import { z } from 'zod';

import { EditAccountScreen } from '@/features/accounts';

export default function EditAccountRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return <Redirect href="/cuentas" />;
  return <EditAccountScreen accountId={parsed.data} />;
}
