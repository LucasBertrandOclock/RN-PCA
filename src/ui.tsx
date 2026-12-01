import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { units, type Ingredient, type Unit } from './domain';

export const color = {
  ink: '#222b20',
  muted: '#535f50',
  green: '#304d37',
  dark: '#1f3626',
  light: '#e5ece0',
  canvas: '#f6f5ee',
  card: '#fffefa',
  line: '#d9ded3',
  white: '#ffffff',
  error: '#8b382b',
};

export function Button({ label, onPress, variant = 'soft', disabled = false, selected }: {
  label: string;
  onPress: () => void;
  variant?: 'soft' | 'primary' | 'outline' | 'danger';
  disabled?: boolean;
  selected?: boolean;
}) {
  return <Pressable
    accessibilityRole="button"
    accessibilityState={{ disabled, selected }}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [styles.button, styles[variant], (pressed || disabled) && styles.dim]}
  >
    <Text style={[styles.buttonText, variant === 'primary' && styles.buttonWhite, variant === 'danger' && styles.error]}>
      {label}
    </Text>
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      {...props}
      accessibilityLabel={label}
      placeholderTextColor={color.muted}
      style={[styles.input, props.multiline && styles.multiline, props.style]}
    />
  </View>;
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <Text accessibilityLiveRegion={error ? 'assertive' : 'polite'} style={[styles.notice, error && styles.error]}>
    {children}
  </Text>;
}

export function Servings({ label = 'Nombre de personnes', value, onChange }: {
  label?: string; value: number; onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.row}>
      <Button label="−" onPress={() => { setDraft(null); onChange(value - 1); }} disabled={value <= 1} />
      <TextInput
        accessibilityLabel={label}
        keyboardType="number-pad"
        maxLength={2}
        value={draft ?? String(value)}
        onChangeText={text => {
          if (!/^\d{0,2}$/.test(text)) return;
          setDraft(text);
          if (Number(text) >= 1) onChange(Number(text));
        }}
        onBlur={() => setDraft(null)}
        selectTextOnFocus
        style={[styles.input, styles.servingsInput]}
      />
      <Button label="+" onPress={() => { setDraft(null); onChange(value + 1); }} disabled={value >= 99} />
    </View>
  </View>;
}

export type IngredientInput = { name: string; quantity: string; unit: Unit };
export const blankIngredient: IngredientInput = { name: '', quantity: '', unit: 'g' };
export const ingredientInput = (item: Ingredient): IngredientInput => ({
  ...item, quantity: String(item.quantity).replace('.', ','),
});

export function readIngredient(input: IngredientInput): Ingredient | null {
  const text = input.quantity.trim().replace(',', '.');
  const quantity = Number(text);
  return input.name.trim() && /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) && quantity > 0 && quantity <= 1e9
    ? { name: input.name.trim(), quantity, unit: input.unit } : null;
}

export function IngredientFields({ value, onChange, index }: {
  value: IngredientInput;
  onChange: (value: IngredientInput) => void;
  index?: number;
}) {
  const [showUnits, setShowUnits] = useState(false);
  const suffix = index === undefined ? '' : ` ${index + 1}`;
  return <View style={styles.field}>
    <Field label={`Ingrédient${suffix}`} value={value.name} placeholder="Ex. Riz" maxLength={100}
      onChangeText={name => onChange({ ...value, name })} />
    <View style={styles.rowEnd}>
      <Field label={`Quantité${suffix}`} value={value.quantity} placeholder="Ex. 250" maxLength={18}
        keyboardType="decimal-pad" style={styles.quantityInput}
        onChangeText={quantity => onChange({ ...value, quantity })} />
      <Button label={`Unité · ${value.unit}`} onPress={() => setShowUnits(!showUnits)} />
    </View>
    {showUnits && <View style={styles.row}>
      {units.map(unit => <Button key={unit} label={unit} selected={unit === value.unit}
        variant={unit === value.unit ? 'primary' : 'outline'} onPress={() => {
          onChange({ ...value, unit });
          setShowUnits(false);
        }} />)}
    </View>}
  </View>;
}

export const styles = StyleSheet.create({
  button: { minHeight: 44, minWidth: 44, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 9, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  soft: { backgroundColor: color.light, borderColor: color.light },
  primary: { backgroundColor: color.green, borderColor: color.green },
  outline: { backgroundColor: color.card, borderColor: color.line },
  danger: { backgroundColor: color.card, borderColor: color.line },
  dim: { opacity: 0.6 },
  buttonText: { color: color.dark, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  buttonWhite: { color: color.white },
  error: { color: color.error },
  field: { gap: 7 },
  label: { color: color.ink, fontWeight: '700', fontSize: 14 },
  input: { borderWidth: 1, borderColor: color.line, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, backgroundColor: color.card, color: color.ink, minHeight: 44, fontSize: 16 },
  multiline: { minHeight: 92, textAlignVertical: 'top' },
  servingsInput: { width: 58, textAlign: 'center', fontWeight: '700' },
  quantityInput: { width: 120 },
  card: { backgroundColor: color.card, padding: 18, borderRadius: 18, borderWidth: 1, borderColor: color.line, gap: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  rowEnd: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end' },
  split: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  stack: { gap: 12 },
  title: { color: color.ink, fontFamily: 'Georgia', fontSize: 32, fontWeight: '700' },
  subtitle: { color: color.ink, fontSize: 19, fontWeight: '700' },
  text: { color: color.ink, fontSize: 15, lineHeight: 22 },
  muted: { color: color.muted, fontSize: 14, lineHeight: 21 },
  notice: { color: color.green, fontWeight: '600', fontSize: 14, lineHeight: 21 },
  line: { borderBottomWidth: 1, borderBottomColor: color.line, paddingBottom: 8 },
});
