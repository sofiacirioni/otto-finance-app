import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  listAccounts,
  LoadFailureView,
  LoadingView,
  splitByArchived,
  useLoadOnFocus,
} from '@/features/accounts';
import { ScreenLayout } from '@/features/navigation';
import { Deco, Pet, SpeechBubble, StateView, type PetExpression } from '@/features/pet';

import {
  listMovementCategories,
  type MovementCategories,
  type TransactionFailure,
} from '../data/transactions-repository';
import type { MovementAccount } from '../domain/movement';
import { MovementForm } from './movement-form';

/** Lo que dice la mascota y con qué cara. Se deriva de lo que pasó, no lo decide nadie más. */
type Mood = { expression: PetExpression; text: string };

const IDLE: Mood = { expression: 'default', text: '¿Qué querés registrar?' };
const SAVED: Mood = { expression: 'cheers', text: '¡Excelente! ¿Querés registrar otro?' };

function failureMood(failure: TransactionFailure): Mood {
  switch (failure.kind) {
    case 'form':
      return { expression: 'error', text: failure.message };
    case 'network':
      return { expression: 'offline', text: 'Sin conexión. Revisá tu internet y probá de nuevo.' };
    case 'unexpected':
      return { expression: 'error', text: 'No pudimos guardar el movimiento. Probá de nuevo.' };
  }
}

type RegisterData = MovementCategories & { accounts: MovementAccount[] };

/** Cuentas activas (las archivadas no se ofrecen) y categorías, en paralelo. */
async function loadRegisterData() {
  const [accounts, categories] = await Promise.all([listAccounts(), listMovementCategories()]);
  if (!accounts.ok) return accounts;
  if (!categories.ok) return categories;
  const active = splitByArchived(accounts.value).active.map(({ id, name, currency }) => ({
    id,
    name,
    currency,
  }));
  return { ok: true as const, value: { ...categories.value, accounts: active } };
}

/** Medidas de la pantalla 3 de Figma (390 × 844). */
const PET_SIZE = 139;
/** Decos: la estrella arriba a la derecha y la que asoma detrás de la tarjeta. */
const TOP_DECO = { size: 47, rotation: 2.49, top: -28, right: 12 };
const CARD_DECO = { size: 99, rotation: 9.71, top: -22, left: -52 };

/**
 * Registrar en modo manual (pantalla 3 de Figma): la mascota con su globo y la tarjeta "Nuevo
 * movimiento". Es una pestaña oculta: el + la abre y la barra inferior queda visible. Al guardar
 * la mascota festeja y la tarjeta queda vacía para otro registro (spec, pantalla 3.4).
 */
export function RegisterScreen() {
  const router = useRouter();
  // `loadRegisterData` es del módulo: es la misma función en cada render.
  const { state, reload } = useLoadOnFocus<RegisterData>(loadRegisterData);
  const [mood, setMood] = useState<Mood>(IDLE);

  if (state.status === 'loading') {
    return (
      <ScreenLayout centered>
        <LoadingView />
      </ScreenLayout>
    );
  }
  if (state.status === 'failed') {
    return (
      <ScreenLayout centered>
        <LoadFailureView
          failure={state.failure}
          message="No pudimos preparar el registro."
          onRetry={reload}
        />
      </ScreenLayout>
    );
  }
  if (state.value.accounts.length === 0) {
    return (
      <ScreenLayout centered>
        <StateView
          type="empty"
          title="Primero, una cuenta"
          message="Para registrar movimientos necesitás al menos una cuenta activa."
          action={{ label: 'Agregar cuenta', onPress: () => router.push('/cuentas/nueva') }}
        />
      </ScreenLayout>
    );
  }

  const { accounts, categories, conversionCategoryId } = state.value;
  return (
    <ScreenLayout avoidKeyboard>
      <View style={styles.header}>
        <Deco
          size={TOP_DECO.size}
          style={[
            styles.deco,
            { top: TOP_DECO.top, right: TOP_DECO.right },
            { transform: [{ rotate: `${TOP_DECO.rotation}deg` }] },
          ]}
        />
        <Pet expression={mood.expression} size={PET_SIZE} decorative style={styles.pet} />
        <SpeechBubble text={mood.text} style={styles.bubble} />
      </View>
      <View>
        <Deco
          size={CARD_DECO.size}
          style={[
            styles.deco,
            { top: CARD_DECO.top, left: CARD_DECO.left },
            { transform: [{ rotate: `${CARD_DECO.rotation}deg` }] },
          ]}
        />
        <MovementForm
          accounts={accounts}
          categories={categories}
          conversionCategoryId={conversionCategoryId}
          onSaved={() => setMood(SAVED)}
          onFailed={(failure) => setMood(failureMood(failure))}
          onEdited={() => setMood(IDLE)}
        />
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  pet: { marginLeft: -4 },
  // En Figma el globo empieza 17 px después de la mascota y 12 px más abajo.
  bubble: { flex: 1, marginLeft: 17, marginTop: 12 },
  deco: { position: 'absolute' },
});
