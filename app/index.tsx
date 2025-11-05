import generateUniqueCode from "@/utils/generateCode";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import * as Sharing from "expo-sharing";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

export default function HomeScreen() {
  const [code, setCode] = useState<string>(() => generateUniqueCode());
  const [linkInput, setLinkInput] = useState<string>("");
  const qrRef = useRef<any>(null);

  const handleGenerate = useCallback(() => {
    setCode(generateUniqueCode());
  }, []);

  const qrValue = useMemo(
    () => (linkInput.trim().length > 0 ? linkInput.trim() : code),
    [linkInput, code]
  );

  const handleCopy = useCallback(async () => {
    try {
      const textToCopy = qrValue;
      await Clipboard.setStringAsync(textToCopy);
      Alert.alert("Copied", "Content copied to clipboard");
    } catch (err) {
      console.error("Copy error:", err);
      Alert.alert("Copy failed", "Unable to copy the content.");
    }
  }, [qrValue]);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({ message: qrValue });
    } catch (err) {
      // No-op; Share can be canceled or fail silently
    }
  }, [qrValue]);

  const handleDownload = useCallback(async () => {
    try {
      if (!qrRef.current) {
        Alert.alert("Not ready", "QR is not ready to export yet.");
        return;
      }

      // Get SVG as base64 PNG via toDataURL
      qrRef.current.toDataURL(async (data: string) => {
        try {
          const pngBase64 = data;
          const timestamp = Date.now();
          const fileName = `qr-code-${timestamp}.png`;
          const fileUri = FileSystem.cacheDirectory + fileName;

          // Write the base64 data to file
          await FileSystem.writeAsStringAsync(fileUri, pngBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });

          console.log("File saved to:", fileUri);

          // Try sharing first (works better in Expo Go)
          const sharingAvailable = await Sharing.isAvailableAsync();
          if (sharingAvailable) {
            await Sharing.shareAsync(fileUri, {
              mimeType: "image/png",
              dialogTitle: "Save or Share QR Code",
            });
            return;
          }

          // Fallback to saving to media library
          const { status } = await MediaLibrary.requestPermissionsAsync();
          if (status === "granted") {
            const asset = await MediaLibrary.createAssetAsync(fileUri);
            await MediaLibrary.createAlbumAsync("QR Codes", asset, false);
            Alert.alert("Saved", "QR code saved to your gallery!");
          } else {
            Alert.alert(
              "Permission needed",
              "Please grant permission to save images."
            );
          }
        } catch (e) {
          console.error("Export error:", e);
          Alert.alert(
            "Export failed",
            "Unable to export the QR image. Error: " + String(e)
          );
        }
      });
    } catch (err) {
      console.error("Download error:", err);
      Alert.alert("Export failed", "Unable to export the QR image.");
    }
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" backgroundColor="#f8fafc" />
      <View style={styles.container}>
        <Text style={styles.title}>QR Code Generator (by timothy)</Text>

        <View style={styles.codeContainer}>
          <Text style={styles.codeLabel}>Generated Code:</Text>
          <Text selectable style={styles.codeText}>
            {code}
          </Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Or enter a link (optional)</Text>
          <TextInput
            placeholder="https://example.com"
            placeholderTextColor="#9ca3af"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            value={linkInput}
            onChangeText={setLinkInput}
            style={styles.input}
          />
          {linkInput.trim().length > 0 && (
            <Text style={styles.activeLabel}>
              ✓ Using custom link for QR code
            </Text>
          )}
        </View>

        <View style={styles.qrContainer}>
          <View style={styles.qrInner}>
            <QRCode
              getRef={(c) => (qrRef.current = c)}
              value={qrValue}
              size={220}
              backgroundColor="#ffffff"
              color="#111827"
            />
          </View>
        </View>

        <View style={styles.buttonsRow}>
          <Pressable
            accessibilityRole="button"
            onPress={handleGenerate}
            style={({ pressed }) => [
              styles.button,
              styles.primaryButton,
              styles.fullWidthButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.buttonText, styles.primaryButtonText]}>
              Generate New Code
            </Text>
          </Pressable>
          <View style={styles.inlineButtons}>
            <Pressable
              accessibilityRole="button"
              onPress={handleCopy}
              style={({ pressed }) => [
                styles.button,
                styles.secondaryButton,
                styles.flexButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.buttonText}>Copy</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleShare}
              style={({ pressed }) => [
                styles.button,
                styles.secondaryButton,
                styles.flexButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.buttonText}>Share</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleDownload}
              style={({ pressed }) => [
                styles.button,
                styles.secondaryButton,
                styles.flexButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.buttonText}>Download</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0f172a",
  },
  codeContainer: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e2e8f0",
    gap: 4,
  },
  codeLabel: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  codeText: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#111827",
  },
  inputContainer: {
    width: "100%",
    gap: 6,
  },
  inputLabel: {
    fontSize: 14,
    color: "#334155",
    fontWeight: "500",
  },
  input: {
    width: "100%",
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e2e8f0",
    color: "#111827",
    fontSize: 14,
  },
  activeLabel: {
    fontSize: 12,
    color: "#16a34a",
    fontWeight: "600",
  },
  qrContainer: {
    marginTop: 8,
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#e5e7eb",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  qrInner: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    overflow: "hidden",
  },
  buttonsRow: {
    marginTop: 16,
    width: "100%",
    gap: 12,
  },
  inlineButtons: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  fullWidthButton: {
    alignSelf: "stretch",
    width: "100%",
  },
  flexButton: {
    flex: 1,
  },
  primaryButton: {
    backgroundColor: "#2563eb",
  },
  primaryButtonText: {
    color: "#ffffff",
  },
  secondaryButton: {
    backgroundColor: "#e5e7eb",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  pressed: {
    opacity: 0.85,
  },
});
