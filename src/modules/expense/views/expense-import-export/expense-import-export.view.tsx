import { useAppDependencies } from "@/app/dependencies-provider";
import { useNavigation } from "@/app/navigator";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import SquircleView from "react-native-fast-squircle";
import { useUnistyles } from "react-native-unistyles";
import { styles } from "./expense-import-export.styles";
import { useExpenseImportExportViewModel } from "./expense-import-export.view-model";

export function ExpenseImportExportView() {
  const { expense } = useAppDependencies();
  const navigation = useNavigation();
  const vm = useExpenseImportExportViewModel(
    expense.repository,
    expense.importExportFiles,
  );

  const { theme } = useUnistyles();

  useEffect(() => {
    navigation.setOptions({
      headerTintColor: theme.colors.typography,
      headerStyle: { backgroundColor: theme.colors.background },
    });
  }, [navigation, theme.colors.background, theme.colors.typography]);

  useEffect(() => {
    if (vm.errorMessage) Alert.alert("Gagal", vm.errorMessage);
  }, [vm.errorMessage]);

  async function handleExport(kind: "csv" | "json") {
    const savedName = await vm.exportFile(kind);
    if (savedName) {
      Alert.alert(
        "File tersimpan",
        `${savedName} berhasil disimpan ke folder yang dipilih.`,
      );
    }
  }

  async function handleCommit() {
    const importedCount = await vm.commit();
    if (importedCount !== null) {
      Alert.alert(
        "Selesai",
        `${importedCount} transaksi berhasil diimpor.`,
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
    }
  }

  function handleImportPress() {
    if (!vm.preview) return;
    if (vm.preview.kind === "json") {
      Alert.alert(
        "Ganti semua transaksi?",
        `${vm.existingCount} transaksi lama akan diganti oleh ${vm.preview.expenses.length} transaksi dari backup.`,
        [
          { text: "Batal", style: "cancel" },
          {
            text: "Ganti data",
            style: "destructive",
            onPress: () => void handleCommit(),
          },
        ],
      );
    } else void handleCommit();
  }

  const button = (label: string, onPress: () => void) => (
    <SquircleView cornerSmoothing={1} style={styles.buttonRounded}>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onPress}
        disabled={vm.busy}
        style={styles.button}
      >
        <Text style={styles.buttonText}>{label}</Text>
      </TouchableOpacity>
    </SquircleView>
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Data transaksi</Text>
      <Text style={styles.text}>
        Simpan transaksi sebagai CSV untuk spreadsheet, atau impor CSV untuk
        menambah transaksi. Gunakan backup JSON untuk memulihkan data transaksi.
      </Text>
      {button("Export CSV", () => void handleExport("csv"))}
      {button("Buat backup JSON", () => void handleExport("json"))}
      {button("Import file", () => void vm.pickFile())}
      {vm.busy && (
        <View style={styles.loading} accessibilityRole="progressbar">
          <ActivityIndicator color={theme.colors.typography} />
          <Text style={styles.text}>Memproses...</Text>
        </View>
      )}
      {vm.preview && (
        <View style={styles.preview}>
          <Text style={styles.previewTitle}>
            Preview {vm.preview.kind.toUpperCase()}
          </Text>
          <Text style={styles.text}>
            {vm.preview.expenses.length} transaksi valid ·{" "}
            {vm.preview.errors.length} masalah
          </Text>
          <Text style={styles.text}>
            {vm.preview.kind === "csv"
              ? "Transaksi akan ditambahkan. Mengimpor file yang sama dua kali akan menggandakan transaksi."
              : `${vm.existingCount} transaksi lama akan diganti oleh data dari backup.`}
          </Text>
          {vm.preview.errors.slice(0, 5).map((error, i) => (
            <Text key={i} style={styles.error}>
              {error}
            </Text>
          ))}
          {!vm.preview.errors.length &&
            vm.preview.expenses.length > 0 &&
            button(
              vm.preview.kind === "csv"
                ? "Tambahkan transaksi"
                : "Pulihkan backup",
              handleImportPress,
            )}
        </View>
      )}
    </ScrollView>
  );
}
