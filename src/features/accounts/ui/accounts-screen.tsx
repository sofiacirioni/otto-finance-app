import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { useTheme } from '@/components/theme-provider';
import { PrimaryButton } from '@/components/ui';
import { stroke } from '@/constants/tokens';
import { ScreenLayout } from '@/features/navigation';
import { StateView } from '@/features/pet';
import { formatMoney } from '@/lib/money';

import { listAccounts } from '../data/accounts-repository';
import { accountTypeLabels, splitByArchived, type Account } from '../domain/account';
import { LoadFailureView, LoadingView } from './load-state-view';
import { useGoBack } from './use-go-back';
import { useLoadOnFocus } from './use-load';

/** Listado de cuentas: activas arriba, archivadas aparte. Sin diseño en Figma todavía. */
export function AccountsScreen() {
  const router = useRouter();
  const goBack = useGoBack('/perfil');
  const { state, reload } = useLoadOnFocus(listAccounts);
  const add = () => router.push('/cuentas/nueva');

  if (state.status !== 'ready') {
    return (
      <ScreenLayout centered onBack={goBack}>
        {state.status === 'loading' ? (
          <LoadingView />
        ) : (
          <LoadFailureView failure={state.failure} onRetry={reload} />
        )}
      </ScreenLayout>
    );
  }

  const { active, archived } = splitByArchived(state.value);

  if (state.value.length === 0) {
    return (
      <ScreenLayout centered onBack={goBack}>
        <StateView
          type="empty"
          title="Todavía no tenés cuentas"
          message="Agregá tu banco, billetera o efectivo con el saldo que tiene hoy."
          action={{ label: 'Agregar cuenta', onPress: add }}
        />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout onBack={goBack}>
      <View className="gap-6">
        <Text variant="title-1" accessibilityRole="header">
          Cuentas
        </Text>
        <AccountList accounts={active} />
        <PrimaryButton label="Agregar cuenta" onPress={add} />
        {archived.length > 0 ? (
          <View className="gap-3">
            <Text variant="subtitle" accessibilityRole="header">
              Archivadas
            </Text>
            <AccountList accounts={archived} />
          </View>
        ) : null}
      </View>
    </ScreenLayout>
  );
}

function AccountList({ accounts }: { accounts: Account[] }) {
  if (accounts.length === 0) return null;
  return (
    <View
      className="overflow-hidden rounded-large border-border-primary bg-background-surface"
      style={{ borderWidth: stroke.fine }}
    >
      {accounts.map((account, index) => (
        <AccountRow key={account.id} account={account} first={index === 0} />
      ))}
    </View>
  );
}

function AccountRow({ account, first }: { account: Account; first: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const balance = formatMoney(account.balance, account.currency);
  const type = accountTypeLabels[account.type];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${account.name}, ${type}, saldo ${balance}`}
      accessibilityHint="Abre la cuenta para editarla"
      onPress={() => router.push({ pathname: '/cuentas/[id]', params: { id: account.id } })}
      className="flex-row items-center gap-3 px-4 py-3"
      style={({ pressed }) => [
        first ? null : { borderTopWidth: stroke.fine, borderColor: colors['border/disabled'] },
        pressed ? { backgroundColor: colors['background/primary-disabled'] } : null,
      ]}
    >
      <View className="flex-1 gap-1">
        <Text numberOfLines={1}>{account.name}</Text>
        <Text variant="tags" className="text-text-secondary">
          {type} · {account.currency}
        </Text>
      </View>
      <Text
        variant="numbers"
        className={account.balance < 0 ? 'text-status-negative' : 'text-text-primary'}
      >
        {balance}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={colors['icon/secondary']} />
    </Pressable>
  );
}
