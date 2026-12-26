import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, View } from 'react-native';

import { Text } from '@/components/text';
import { FormCard, SecondaryButton, TextArea } from '@/components/ui';
import { stroke } from '@/constants/tokens';
import { ScreenLayout } from '@/features/navigation';
import { currencies, formatAmount, formatMoney, type Currency } from '@/lib/money';

import {
  createAccount,
  getAccount,
  setAccountArchived,
  updateAccount,
  type Result,
} from '../data/accounts-repository';
import {
  accountTypeLabels,
  accountTypes,
  currencyLabels,
  openingBalanceLabel,
  openingInputFromBalance,
  validateAccountForm,
  type AccountDetail,
  type AccountFailure,
  type AccountFormErrors,
  type AccountFormInput,
  type AccountType,
} from '../domain/account';
import { LoadFailureView, LoadingView } from './load-state-view';
import { useGoBack } from './use-go-back';
import { useLoadOnFocus } from './use-load';

/** Alta de una cuenta. */
export function NewAccountScreen() {
  const goBack = useGoBack('/cuentas');
  return (
    <FormLayout onBack={goBack}>
      <AccountForm onDone={goBack} />
    </FormLayout>
  );
}

/** Edición, archivado y desarchivado de una cuenta. */
export function EditAccountScreen({ accountId }: { accountId: string }) {
  const goBack = useGoBack('/cuentas');
  const load = useCallback(() => getAccount(accountId), [accountId]);
  const { state, reload } = useLoadOnFocus(load);

  return (
    <FormLayout onBack={goBack} centered={state.status !== 'ready'}>
      {state.status === 'loading' ? <LoadingView /> : null}
      {state.status === 'failed' ? (
        <LoadFailureView failure={state.failure} onRetry={reload} />
      ) : null}
      {state.status === 'ready' ? (
        // La key rearma el formulario si cambia el estado de archivo (desarchivar recarga).
        <AccountForm
          key={`${state.value.id}-${state.value.archivedAt ?? 'active'}`}
          account={state.value}
          onDone={goBack}
          onArchivedChange={reload}
        />
      ) : null}
    </FormLayout>
  );
}

function FormLayout({
  onBack,
  centered,
  children,
}: {
  onBack: () => void;
  centered?: boolean;
  children: ReactNode;
}) {
  return (
    <ScreenLayout onBack={onBack} centered={centered} avoidKeyboard>
      {children}
    </ScreenLayout>
  );
}

type AccountFormProps = {
  /** Cuenta a editar. Sin ella, el formulario es de alta. */
  account?: AccountDetail;
  onDone: () => void;
  onArchivedChange?: () => void;
};

function initialValues(account?: AccountDetail): AccountFormInput {
  if (!account) return { name: '', type: 'bank', currency: 'ARS', openingBalance: '' };
  const opening = openingInputFromBalance(account.type, account.openingBalance);
  return {
    name: account.name,
    type: account.type,
    currency: account.currency,
    openingBalance: opening === 0 ? '' : formatAmount(opening),
  };
}

function AccountForm({ account, onDone, onArchivedChange }: AccountFormProps) {
  const editing = account !== undefined;
  const archived = account?.archivedAt != null;
  const [values, setValues] = useState(() => initialValues(account));
  const [errors, setErrors] = useState<AccountFormErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [blocking, setBlocking] = useState<{ failure: AccountFailure; retry: () => void } | null>(
    null,
  );
  const pendingRef = useRef(false);

  const setValue = <K extends keyof AccountFormInput>(field: K, value: AccountFormInput[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
    setMessage(null);
  };

  /** Corre un pedido y muestra la falla donde corresponde; Reintentar lo repite igual. */
  async function run(request: () => Promise<Result<unknown>>, onSuccess: () => void) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setBlocking(null);
    setMessage(null);
    const result = await request();
    pendingRef.current = false;
    setPending(false);

    if (result.ok) {
      onSuccess();
      return;
    }
    const { failure } = result;
    if (failure.kind === 'field') setErrors((current) => ({ ...current, name: failure.message }));
    else if (failure.kind === 'form') setMessage(failure.message);
    else setBlocking({ failure, retry: () => void run(request, onSuccess) });
  }

  function save() {
    // Cerrar el teclado antes de enviar: si después aparece un error o se vuelve atrás, no queda
    // abierto sobre una pantalla sin campos.
    Keyboard.dismiss();
    const validation = validateAccountForm(values);
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    const form = validation.value;
    void run(() => (account ? updateAccount(account.id, form) : createAccount(form)), onDone);
  }

  function toggleArchived() {
    if (!account) return;
    void run(
      () => setAccountArchived(account.id, !archived),
      archived ? () => onArchivedChange?.() : onDone,
    );
  }

  if (blocking) {
    return (
      <LoadFailureView
        failure={blocking.failure}
        message="No pudimos guardar los cambios."
        onRetry={() => {
          setBlocking(null);
          blocking.retry();
        }}
      />
    );
  }

  const disabled = archived || pending;

  return (
    <FormCard
      title={editing ? account.name : 'Nueva cuenta'}
      subtitle={
        account
          ? `Saldo actual: ${formatMoney(account.balance, account.currency)}`
          : 'Después vas a registrar sus movimientos.'
      }
      actionLabel={archived ? 'Desarchivar cuenta' : editing ? 'Guardar' : 'Crear cuenta'}
      onAction={archived ? toggleArchived : save}
      actionDisabled={pending}
      footer={
        editing && !archived ? (
          <SecondaryButton label="Archivar cuenta" onPress={toggleArchived} disabled={pending} />
        ) : null
      }
    >
      {archived ? (
        <Notice>
          Esta cuenta está archivada: no acepta movimientos nuevos. Desarchivala para editarla.
        </Notice>
      ) : null}

      <Field label="Nombre">
        <TextArea
          value={values.name}
          onChangeText={(text) => setValue('name', text)}
          placeholder="Ej.: Banco Galicia"
          accessibilityLabel="Nombre"
          maxLength={60}
          editable={!disabled}
          error={errors.name}
        />
      </Field>

      <Field label="Tipo">
        <Options
          label="Tipo"
          options={accountTypes.map((type) => ({ value: type, label: accountTypeLabels[type] }))}
          selected={values.type}
          onSelect={(type: AccountType) => setValue('type', type)}
          disabled={disabled}
        />
      </Field>

      <Field
        label="Moneda"
        note={editing ? 'La moneda no se puede cambiar después de crear la cuenta.' : undefined}
      >
        <Options
          label="Moneda"
          options={currencies.map((currency) => ({
            value: currency,
            label: currencyLabels[currency],
          }))}
          selected={values.currency}
          onSelect={(currency: Currency) => setValue('currency', currency)}
          disabled={disabled || editing}
        />
      </Field>

      <Field label={openingBalanceLabel(values.type)}>
        <TextArea
          value={values.openingBalance}
          onChangeText={(text) => setValue('openingBalance', text)}
          placeholder="0"
          accessibilityLabel={openingBalanceLabel(values.type)}
          keyboardType="decimal-pad"
          editable={!disabled}
          error={errors.openingBalance}
        />
      </Field>

      {message ? (
        <Text
          variant="smaller-body"
          className="text-center text-status-negative"
          accessibilityLiveRegion="polite"
        >
          {message}
        </Text>
      ) : null}
    </FormCard>
  );
}

function Field({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="tags">{label}</Text>
      {children}
      {note ? (
        <Text variant="smaller-body" className="text-text-secondary">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-medium bg-background-primary-disabled p-3">
      <Text variant="smaller-body">{children}</Text>
    </View>
  );
}

type OptionsProps<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
  disabled?: boolean;
};

/** Opciones excluyentes como chips (el `type-selector` de Figma todavía no está en código). */
function Options<T extends string>({
  label,
  options,
  selected,
  onSelect,
  disabled = false,
}: OptionsProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row flex-wrap gap-2"
    >
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isSelected, disabled }}
            disabled={disabled}
            onPress={() => onSelect(option.value)}
            className={
              isSelected
                ? 'rounded-full border-border-primary bg-background-accent px-3 py-2'
                : 'rounded-full border-border-primary bg-background-surface px-3 py-2'
            }
            style={{ borderWidth: stroke.fine, opacity: disabled && !isSelected ? 0.5 : 1 }}
          >
            <Text variant="buttons" className={isSelected ? 'text-text-inverse' : undefined}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
