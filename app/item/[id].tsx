import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS } from '../../constants/theme';
import { UNIT_OPTIONS } from '../../constants/units';
import { ItemCategory, StorageLocation } from '../../types/grocery';
import {
  useItem,
  useUpdateItem,
  validateItemQuantities,
} from '../../stores/pantryStore';

const CATEGORY_OPTIONS: { value: ItemCategory; label: string }[] = [
  { value: 'produce', label: 'Produce' },
  { value: 'protein', label: 'Protein' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'grains', label: 'Grains' },
  { value: 'condiments', label: 'Condiments' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'frozen', label: 'Frozen' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'other', label: 'Other' },
];

const LOCATION_OPTIONS: { value: StorageLocation; label: string }[] = [
  { value: 'fridge', label: 'Fridge' },
  { value: 'freezer', label: 'Freezer' },
  { value: 'pantry', label: 'Pantry' },
];

function PickerField({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity style={styles.fieldSelect} activeOpacity={0.7} onPress={onPress}>
        <Text style={styles.fieldSelectText}>{value}</Text>
        <Text style={styles.fieldSelectChevron}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function EditItemScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useItem(id);
  const updateItem = useUpdateItem();

  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState<ItemCategory>(item?.category ?? 'other');
  const [storageLocation, setStorageLocation] = useState<StorageLocation>(
    item?.storageLocation ?? 'fridge',
  );
  const [expirationDate, setExpirationDate] = useState<Date>(
    item?.effectiveExpirationDate ?? new Date(),
  );
  const [originalQty, setOriginalQty] = useState(
    item ? String(item.originalQuantity) : '',
  );
  const [remainingQty, setRemainingQty] = useState(
    item ? String(item.remainingQuantity) : '',
  );
  const [unit, setUnit] = useState(item?.unitOfMeasure ?? 'units');
  const [barcode, setBarcode] = useState(item?.barcode ?? '');

  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The item may have a unit saved before the expanded list existed; keep
  // it selectable so opening the form never silently changes it.
  const unitOptions = UNIT_OPTIONS.includes(unit) ? UNIT_OPTIONS : [unit, ...UNIT_OPTIONS];

  if (!item) {
    return (
      <View style={[styles.root, styles.notFound, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.notFoundText}>This item is no longer in your pantry.</Text>
        <TouchableOpacity style={styles.saveButton} onPress={() => router.back()} activeOpacity={0.7}>
          <Text style={styles.saveButtonText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const categoryLabel =
    CATEGORY_OPTIONS.find((o) => o.value === category)?.label ?? 'Other';
  const locationLabel =
    LOCATION_OPTIONS.find((o) => o.value === storageLocation)?.label ?? 'Fridge';
  const dateLabel = expirationDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const save = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Name cannot be empty.');
      return;
    }
    const original = parseFloat(originalQty);
    const remaining = parseFloat(remainingQty);
    const qtyError = validateItemQuantities(original, remaining);
    if (qtyError) {
      setError(qtyError);
      return;
    }
    // The edited date is the date the user sees: it becomes both the
    // printed and the effective expiration. While frozen, the effective
    // date is the freezer date, so keep all three in agreement.
    updateItem(item.id, {
      name: trimmedName,
      category,
      storageLocation,
      effectiveExpirationDate: expirationDate,
      printedExpirationDate: expirationDate,
      ...(storageLocation === 'freezer'
        ? { freezerExpirationDate: expirationDate }
        : {}),
      originalQuantity: original,
      remainingQuantity: remaining,
      unitOfMeasure: unit,
      barcode: barcode.trim() || undefined,
    });
    router.back();
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={8}
          activeOpacity={0.7}
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={22} color="#EAF3DE" />
        </TouchableOpacity>
        <Text style={styles.title}>Edit details</Text>
        <TouchableOpacity style={styles.headerSave} onPress={save} activeOpacity={0.7}>
          <Text style={styles.headerSaveText}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.itemSubtitle}>{item.name}</Text>

        <Text style={styles.sectionLabel}>Name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={(t) => {
            setName(t);
            setError(null);
          }}
          placeholder="Item name"
          placeholderTextColor={COLORS.textSecondary}
        />

        <PickerField
          label="Category"
          value={categoryLabel}
          onPress={() => setShowCategoryPicker(true)}
        />
        <PickerField
          label="Storage location"
          value={locationLabel}
          onPress={() => setShowLocationPicker(true)}
        />
        <PickerField
          label="Expiration date"
          value={dateLabel}
          onPress={() => setShowDatePicker(true)}
        />
        <PickerField
          label="Unit of measure"
          value={unit}
          onPress={() => setShowUnitPicker(true)}
        />

        <Text style={styles.sectionLabel}>Original quantity</Text>
        <TextInput
          style={styles.input}
          value={originalQty}
          onChangeText={(t) => {
            setOriginalQty(t);
            setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={COLORS.textSecondary}
        />

        <Text style={styles.sectionLabel}>Remaining quantity</Text>
        <TextInput
          style={styles.input}
          value={remainingQty}
          onChangeText={(t) => {
            setRemainingQty(t);
            setError(null);
          }}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={COLORS.textSecondary}
        />

        <Text style={styles.sectionLabel}>Barcode</Text>
        <TextInput
          style={styles.input}
          value={barcode}
          onChangeText={setBarcode}
          keyboardType="number-pad"
          placeholder="Barcode (optional)"
          placeholderTextColor={COLORS.textSecondary}
        />

        {error && <Text style={styles.errorText}>{error}</Text>}

        <TouchableOpacity style={styles.saveButton} onPress={save} activeOpacity={0.7}>
          <Text style={styles.saveButtonText}>Save changes</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={showCategoryPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCategoryPicker(false)}
        />
        <View style={[styles.pickerPanel, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.pickerPanelTitle}>Category</Text>
          {CATEGORY_OPTIONS.map(({ value, label }) => (
            <TouchableOpacity
              key={value}
              style={[styles.pickerOption, category === value && styles.pickerOptionActive]}
              activeOpacity={0.7}
              onPress={() => {
                setCategory(value);
                setShowCategoryPicker(false);
              }}
            >
              <Text style={[styles.pickerOptionText, category === value && styles.pickerOptionTextActive]}>
                {label}
              </Text>
              {category === value && <Text style={styles.pickerOptionCheck}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      <Modal
        visible={showLocationPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLocationPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowLocationPicker(false)}
        />
        <View style={[styles.pickerPanel, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.pickerPanelTitle}>Storage location</Text>
          {LOCATION_OPTIONS.map(({ value, label }) => (
            <TouchableOpacity
              key={value}
              style={[styles.pickerOption, storageLocation === value && styles.pickerOptionActive]}
              activeOpacity={0.7}
              onPress={() => {
                setStorageLocation(value);
                setShowLocationPicker(false);
              }}
            >
              <Text style={[styles.pickerOptionText, storageLocation === value && styles.pickerOptionTextActive]}>
                {label}
              </Text>
              {storageLocation === value && <Text style={styles.pickerOptionCheck}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      <Modal
        visible={showUnitPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowUnitPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowUnitPicker(false)}
        />
        <View style={[styles.pickerPanel, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.pickerPanelTitle}>Unit of measure</Text>
          {unitOptions.map((u) => (
            <TouchableOpacity
              key={u}
              style={[styles.pickerOption, unit === u && styles.pickerOptionActive]}
              activeOpacity={0.7}
              onPress={() => {
                setUnit(u);
                setShowUnitPicker(false);
              }}
            >
              <Text style={[styles.pickerOptionText, unit === u && styles.pickerOptionTextActive]}>
                {u}
              </Text>
              {unit === u && <Text style={styles.pickerOptionCheck}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      {showDatePicker && (
        <DateTimePicker
          value={expirationDate}
          mode="date"
          display="spinner"
          onChange={(_, date) => {
            setShowDatePicker(false);
            if (date) setExpirationDate(date);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 10,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backButton: {
    padding: 4,
  },
  title: {
    color: '#EAF3DE',
    fontSize: 20,
    fontWeight: '500',
    flex: 1,
  },
  headerSave: {
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  headerSaveText: {
    color: '#EAF3DE',
    fontSize: 15,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  itemSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.cardWhite,
    borderWidth: 0.5,
    borderColor: COLORS.borderColor,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    fontSize: 14,
    color: COLORS.darkGreen,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.subtleBorder,
  },
  fieldLabel: {
    fontSize: 14,
    color: COLORS.darkGreen,
  },
  fieldSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fieldSelectText: {
    fontSize: 14,
    color: COLORS.primaryGreen,
    fontWeight: '500',
  },
  fieldSelectChevron: {
    fontSize: 18,
    color: COLORS.textSecondary,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.redText,
    marginTop: 12,
  },
  saveButton: {
    backgroundColor: COLORS.primaryGreen,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  saveButtonText: {
    color: '#EAF3DE',
    fontSize: 14,
    fontWeight: '500',
  },
  notFound: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  notFoundText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  pickerPanel: {
    backgroundColor: COLORS.cardWhite,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    padding: 16,
  },
  pickerPanelTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.subtleBorder,
  },
  pickerOptionActive: {
    backgroundColor: COLORS.statCardBg,
  },
  pickerOptionText: {
    fontSize: 14,
    color: COLORS.darkGreen,
  },
  pickerOptionTextActive: {
    color: COLORS.primaryGreen,
    fontWeight: '500',
  },
  pickerOptionCheck: {
    fontSize: 14,
    color: COLORS.primaryGreen,
    fontWeight: '600',
  },
});
