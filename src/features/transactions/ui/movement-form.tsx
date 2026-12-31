import { useRef, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { Text } from '@/components/text';
import { FormCard, TextArea } from '@/components/ui';
import { parseAmount, type Currency } from '@/lib/money';

import { registerMovement, type TransactionFailure } from '../data/transactions-repository';
import {
  amountCurrency,
  categoriesFor,
  conversionPair,
  conversionRateLabel,
  dayLabel,
  destinationAccounts,
  emptyMovement,
  validateMovement,
  withAccount,
  withType,
  type MovementAccount,
  type MovementCategory,
  type MovementFormErrors,
  type MovementFormInput,
  type MovementType,
} from '../domain/movement';
import { OptionSheet, type SheetOption } from './bottom-sheet';
import { DateSheet } from './date-sheet';
import { FieldInputRow, FieldRow } from './field-row';
import { TypeSelector } from './type-selector';

const currencySymbols: Record<Currency, string> = { ARS: '$', USD: 'US$' };

/** El color del monto lo da el tipo: rojo si sale, verde si entra, neutro si se mueve. */
const amountColor: Record<MovementType, string> = {
  expense: 'text-status-negative',
  income: 'text-status-positive',
  transfer: 'text-text-primary',
};

type Sheet = 'category' | 'account' | 'toAccount' | 'date' | null;

export type MovementFormProps = {
  accounts: MovementAccount[];
  categories: MovementCategory[];
  conversionCategoryId: string | null;
  /** Se guardó: la tarjeta ya quedó vacía para otro registro. */
  onSaved: () => void;
  /** No se pudo guardar; la tarjeta conserva lo cargado. */
  onFailed: (failure: TransactionFailure) => void;
  /** El usuario cambió algo después de guardar o de una falla. */
  onEdited: () => void;
};

function accountOptions(accounts: MovementAccount[]): SheetOption[] {
  return accounts.map((a) => ({ value: a.id, label: a.name, detail: a.currency }));
}

/** `form/movement` dentro de la `form-card` "Nuevo movimiento" (pantalla 3 de Figma). */
export function MovementForm({
  accounts,
  categories,
  conversionCategoryId,
  onSaved,
  onFailed,
  onEdited,
}: MovementFormProps) {
  const [values, setValues] = useState(() => emptyMovement(new Date()));
  const [errors, setErrors] = useState<MovementFormErrors>({});
  const [sheet, setSheet] = useState<Sheet>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const now = new Date();

  /** Aplica un cambio, borra los errores de los campos tocados y avisa que se editó. */
  function update(next: (current: MovementFormInput) => MovementFormInput) {
    const updated = next(values);
    const touched = (Object.keys(updated) as (keyof MovementFormInput)[]).filter(
      (key) => updated[key] !== values[key],
    );
    setValues(updated);
    if (touched.some((key) => errors[key])) {
      setErrors((current) => {
        const cleaned = { ...current };
        for (const key of touched) delete cleaned[key];
        return cleaned;
      });
    }
    onEdited();
  }

  const set =
    <K extends keyof MovementFormInput>(field: K) =>
    (value: MovementFormInput[K]) =>
      update((current) => ({ ...current, [field]: value }));

  async function save() {
    if (pendingRef.current) return;
    // Cerrar el teclado antes de enviar, así no queda abierto sobre el mensaje de la mascota.
    Keyboard.dismiss();
    const validation = validateMovement(values, {
      accounts,
      categories,
      conversionCategoryId,
      now: new Date(),
    });
    if (!validation.ok) {
      setErrors(validation.errors);
      if (validation.message) onFailed({ kind: 'form', message: validation.message });
      return;
    }

    pendingRef.current = true;
    setPending(true);
    const result = await registerMovement(validation.value);
    pendingRef.current = false;
    setPending(false);

    if (result.ok) {
      setValues(emptyMovement(new Date()));
      setErrors({});
      onSaved();
    } else {
      onFailed(result.failure);
    }
  }

  const isTransfer = values.type === 'transfer';
  const account = accounts.find((a) => a.id === values.accountId);
  const toAccount = accounts.find((a) => a.id === values.toAccountId);
  const category = categories.find((c) => c.id === values.categoryId);
  const pair = conversionPair(values, accounts);
  const currency = amountCurrency(values.accountId, accounts);
  const outgoing = parseAmount(values.amount);
  const incoming = parseAmount(values.incomingAmount);
  const rate =
    pair && outgoing !== null && incoming !== null
      ? conversionRateLabel(
          { cents: outgoing, currency: pair.from.currency },
          { cents: incoming, currency: pair.to.currency },
        )
      : null;

  return (
    <FormCard
      title="Nuevo movimiento"
      actionLabel="Guardar"
      onAction={() => void save()}
      // Spec: Guardar se habilita cuando hay monto; lo que falte se marca al tocarlo.
      actionDisabled={values.amount.trim() === '' || pending}
    >
      <TypeSelector
        selected={values.type}
        onSelect={(type) => update((current) => withType(current, type))}
        disabled={pending}
      />

      {pair ? <AmountLabel text={`Sale de ${pair.from.name}`} /> : null}
      <TextArea
        value={values.amount}
        onChangeText={set('amount')}
        prefix={currencySymbols[currency]}
        placeholder="0"
        accessibilityLabel={pair ? `Monto que sale de ${pair.from.name}` : 'Monto'}
        keyboardType="decimal-pad"
        inputClassName={amountColor[values.type]}
        editable={!pending}
        error={errors.amount}
      />
      {pair ? (
        <>
          <AmountLabel text={`Entra en ${pair.to.name}`} />
          <TextArea
            value={values.incomingAmount}
            onChangeText={set('incomingAmount')}
            prefix={currencySymbols[pair.to.currency]}
            placeholder="0"
            accessibilityLabel={`Monto que entra en ${pair.to.name}`}
            keyboardType="decimal-pad"
            editable={!pending}
            error={errors.incomingAmount}
          />
          {rate ? (
            <Text variant="smaller-body" className="text-center text-text-secondary">
              Cotización: {rate}
            </Text>
          ) : null}
        </>
      ) : null}

      <View>
        <FieldInputRow
          label="Descripción"
          value={values.note}
          onChangeText={set('note')}
          placeholder="Ej: verdulería"
          maxLength={200}
          error={errors.note}
          disabled={pending}
        />
        {isTransfer ? (
          <>
            <FieldRow
              label="Origen"
              value={account?.name}
              placeholder="Elegí una cuenta"
              onPress={() => setSheet('account')}
              error={errors.accountId}
              disabled={pending}
            />
            <FieldRow
              label="Destino"
              value={toAccount?.name}
              placeholder="Elegí una cuenta"
              onPress={() => setSheet('toAccount')}
              error={errors.toAccountId}
              disabled={pending}
            />
          </>
        ) : (
          <>
            <FieldRow
              label="Categoría"
              value={category?.name}
              placeholder="Elegí una categoría"
              onPress={() => setSheet('category')}
              error={errors.categoryId}
              disabled={pending}
            />
            <FieldRow
              label="Cuenta"
              value={account?.name}
              placeholder="Elegí una cuenta"
              onPress={() => setSheet('account')}
              error={errors.accountId}
              disabled={pending}
            />
          </>
        )}
        <FieldRow
          label="Fecha"
          value={dayLabel(values.day, now)}
          placeholder="Hoy"
          onPress={() => setSheet('date')}
          error={errors.day}
          disabled={pending}
        />
      </View>

      <OptionSheet
        visible={sheet === 'category'}
        title="Categoría"
        options={categoriesFor(values.type, categories).map((c) => ({
          value: c.id,
          label: c.name,
        }))}
        selected={values.categoryId}
        onSelect={set('categoryId')}
        onClose={() => setSheet(null)}
        emptyMessage="No tenés categorías para este tipo."
      />
      <OptionSheet
        visible={sheet === 'account'}
        title={isTransfer ? 'Cuenta de origen' : 'Cuenta'}
        options={accountOptions(accounts)}
        selected={values.accountId}
        onSelect={(id) => update((current) => withAccount(current, id))}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'toAccount'}
        title="Cuenta de destino"
        options={accountOptions(destinationAccounts(accounts, values.accountId))}
        selected={values.toAccountId}
        onSelect={set('toAccountId')}
        onClose={() => setSheet(null)}
        emptyMessage="Necesitás otra cuenta activa para transferir."
      />
      <DateSheet
        visible={sheet === 'date'}
        day={values.day}
        now={now}
        onSelect={set('day')}
        onClose={() => setSheet(null)}
      />
    </FormCard>
  );
}

function AmountLabel({ text }: { text: string }) {
  return (
    <Text variant="tags" className="-mb-2">
      {text}
    </Text>
  );
}
