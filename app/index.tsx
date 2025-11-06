// index.tsx
import { CustomAlert, CustomAlertButton } from "@/components/CustomAlert";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { useTheme } from "@/context/ThemeContext";
import { shortenUrl } from "@/utils/shortenUrl";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import * as Sharing from "expo-sharing";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

interface AlertConfig {
  visible: boolean;
  title: string;
  message: string;
  buttons?: CustomAlertButton[];
  type?: "success" | "error" | "info" | "warning";
}

export default function HomeScreen() {
  const { isDarkMode } = useTheme();

  const [linkInput, setLinkInput] = useState<string>("");
  const [originalUrl, setOriginalUrl] = useState<string>("");
  const [shortUrl, setShortUrl] = useState<string>("");
  const [shortCode, setShortCode] = useState<string>("");
  const [provider, setProvider] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedShort, setCopiedShort] = useState<boolean>(false);
  const [copiedOriginal, setCopiedOriginal] = useState<boolean>(false);
  const [alert, setAlert] = useState<AlertConfig>({
    visible: false,
    title: "",
    message: "",
    type: "info",
  });

  const qrRef = useRef<any>(null);
  const headerFadeAnim = useRef(new Animated.Value(1)).current;

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const qrScaleAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Separate animation value for theme colors (non-native)
  // Use useState to ensure we can recreate the value if needed
  const [themeColorAnim] = useState(
    () => new Animated.Value(isDarkMode ? 1 : 0)
  );
  const prevThemeRef = useRef(isDarkMode);

  // Native-only animations
  const qrRotateAnim = useRef(new Animated.Value(0)).current;
  const qrOpacityAnim = useRef(new Animated.Value(0)).current;

  const showAlert = useCallback(
    (
      title: string,
      message: string,
      type: "success" | "error" | "info" | "warning" = "info",
      buttons?: CustomAlertButton[]
    ) => {
      setAlert({
        visible: true,
        title,
        message,
        type,
        buttons: buttons || [{ text: "OK" }],
      });
    },
    []
  );

  const hideAlert = useCallback(() => {
    setAlert((prev) => ({ ...prev, visible: false }));
  }, []);

  // Animate theme color when isDarkMode changes (non-native only)
  useEffect(() => {
    // Only animate if theme actually changed
    if (prevThemeRef.current !== isDarkMode) {
      prevThemeRef.current = isDarkMode;
      const targetValue = isDarkMode ? 1 : 0;

      // Stop any existing animation first
      themeColorAnim.stopAnimation();

      // Use requestAnimationFrame to ensure we're in a clean state before animating
      requestAnimationFrame(() => {
        // Create a fresh animation with non-native driver
        Animated.timing(themeColorAnim, {
          toValue: targetValue,
          duration: 500,
          useNativeDriver: false, // Must be false for color interpolation
        }).start();
      });
    }
  }, [isDarkMode, themeColorAnim]);

  // QR Code formation animation
  useEffect(() => {
    if (shortUrl) {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.spring(qrScaleAnim, {
            toValue: 1,
            tension: 40,
            friction: 6,
            useNativeDriver: true,
          }),
          Animated.timing(qrRotateAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(qrOpacityAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      qrScaleAnim.setValue(0);
      qrRotateAnim.setValue(0);
      qrOpacityAnim.setValue(0);
    }
  }, [shortUrl]);

  // Pulse animation for loading
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );

    if (isLoading) {
      pulse.start();
    } else {
      pulse.stop();
      pulseAnim.setValue(1);
    }

    return () => pulse.stop();
  }, [isLoading]);

  const handleGenerate = useCallback(async () => {
    if (linkInput.trim().length === 0) {
      showAlert(
        "No URL",
        "Please enter a URL to shorten and generate QR code",
        "warning"
      );
      return;
    }

    setIsLoading(true);

    try {
      const result = await shortenUrl(linkInput.trim());

      setOriginalUrl(result.originalUrl);
      setShortUrl(result.shortUrl);
      setShortCode(result.shortCode);
      setProvider(result.provider);

      showAlert("Success!", "URL shortened and QR code generated!", "success");
    } catch (err) {
      console.error("Shorten error:", err);
      showAlert(
        "Error",
        err instanceof Error
          ? err.message
          : "Failed to shorten URL. Please try again.",
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  }, [linkInput, showAlert]);

  const handleClear = useCallback(() => {
    setLinkInput("");
    setOriginalUrl("");
    setShortUrl("");
    setShortCode("");
    setProvider("");
  }, []);

  const handleCopyShort = useCallback(async () => {
    if (!shortUrl) {
      showAlert("Nothing to copy", "Generate a short URL first", "warning");
      return;
    }

    try {
      await Clipboard.setStringAsync(shortUrl);
      setCopiedShort(true);
      setTimeout(() => setCopiedShort(false), 2000);
    } catch (err) {
      console.error("Copy error:", err);
      showAlert("Copy failed", "Unable to copy the content.", "error");
    }
  }, [shortUrl, showAlert]);

  const handleCopyOriginal = useCallback(async () => {
    if (!originalUrl) {
      showAlert("Nothing to copy", "Generate a URL first", "warning");
      return;
    }

    try {
      await Clipboard.setStringAsync(originalUrl);
      setCopiedOriginal(true);
      setTimeout(() => setCopiedOriginal(false), 2000);
    } catch (err) {
      console.error("Copy error:", err);
      showAlert("Copy failed", "Unable to copy the content.", "error");
    }
  }, [originalUrl, showAlert]);

  const handleShare = useCallback(async () => {
    if (!shortUrl) {
      showAlert("Nothing to share", "Generate a short URL first", "warning");
      return;
    }

    try {
      await Share.share({
        message: `Check out this link: ${shortUrl}`,
      });
    } catch (err) {
      // Share can be canceled silently
    }
  }, [shortUrl, showAlert]);

  const handleDownload = useCallback(async () => {
    if (!shortUrl) {
      showAlert("Nothing to download", "Generate a QR code first", "warning");
      return;
    }

    try {
      if (!qrRef.current) {
        showAlert("Not ready", "QR is not ready to export yet.", "warning");
        return;
      }

      qrRef.current.toDataURL(async (data: string) => {
        try {
          const pngBase64 = data;
          const timestamp = Date.now();
          const fileName = `qr-code-${shortCode}-${timestamp}.png`;
          const fileUri = FileSystem.cacheDirectory + fileName;

          await FileSystem.writeAsStringAsync(fileUri, pngBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });

          const sharingAvailable = await Sharing.isAvailableAsync();
          if (sharingAvailable) {
            await Sharing.shareAsync(fileUri, {
              mimeType: "image/png",
              dialogTitle: "Save or Share QR Code",
            });
            return;
          }

          const { status } = await MediaLibrary.requestPermissionsAsync();
          if (status === "granted") {
            const asset = await MediaLibrary.createAssetAsync(fileUri);
            await MediaLibrary.createAlbumAsync("QR Codes", asset, false);
            showAlert("Saved", "QR code saved to your gallery!", "success");
          } else {
            showAlert(
              "Permission needed",
              "Please grant permission to save images.",
              "warning"
            );
          }
        } catch (e) {
          console.error("Export error:", e);
          showAlert(
            "Export failed",
            "Unable to export the QR image. Error: " + String(e),
            "error"
          );
        }
      });
    } catch (err) {
      console.error("Download error:", err);
      showAlert("Export failed", "Unable to export the QR image.", "error");
    }
  }, [shortUrl, shortCode, showAlert]);

  // Theme definitions
  const lightTheme = {
    bg: "#fafafa",
    cardBg: "#ffffff",
    text: "#18181b",
    textSecondary: "#71717a",
    textTertiary: "#a1a1aa",
    inputBg: "#fafafa",
    inputBorder: "#e4e4e7",
    buttonBg: "#18181b",
    buttonText: "#ffffff",
    actionButtonBg: "#fafafa",
    actionButtonBorder: "#e4e4e7",
    actionButtonText: "#52525b",
    divider: "#f4f4f5",
    qrBorder: "#f4f4f5",
    statusBar: "dark" as const,
  };

  const darkTheme = {
    bg: "#0a0a0a",
    cardBg: "#18181b",
    text: "#fafafa",
    textSecondary: "#a1a1aa",
    textTertiary: "#71717a",
    inputBg: "#27272a",
    inputBorder: "#3f3f46",
    buttonBg: "#fafafa",
    buttonText: "#18181b",
    actionButtonBg: "#27272a",
    actionButtonBorder: "#3f3f46",
    actionButtonText: "#d4d4d8",
    divider: "#27272a",
    qrBorder: "#27272a",
    statusBar: "light" as const,
  };

  // Animated background color (non-native)
  const bgColor = themeColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [lightTheme.bg, darkTheme.bg],
  });

  const cardBgColor = themeColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [lightTheme.cardBg, darkTheme.cardBg],
  });

  const textColor = themeColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [lightTheme.text, darkTheme.text],
  });

  const theme = isDarkMode ? darkTheme : lightTheme;

  const qrRotation = qrRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Animated.View style={[styles.safeArea, { backgroundColor: bgColor }]}>
      <StatusBar style={theme.statusBar} backgroundColor={theme.bg} />

      <View style={styles.darkModeToggle}>
        <ThemeSwitcher />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
      >
        <View style={styles.container}>
          {/* Header */}
          <Animated.View style={[styles.header, { opacity: headerFadeAnim }]}>
            <Animated.View
              style={[styles.iconBadge, { backgroundColor: cardBgColor }]}
            >
              <Text style={styles.iconEmoji}>🔗</Text>
            </Animated.View>
            <Animated.Text style={[styles.title, { color: textColor }]}>
              URL Shortener
            </Animated.Text>
            <Animated.Text
              style={[
                styles.subtitle,
                {
                  color: themeColorAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [
                      lightTheme.textSecondary,
                      darkTheme.textSecondary,
                    ],
                  }),
                },
              ]}
            >
              Create short links and QR codes instantly
            </Animated.Text>
          </Animated.View>

          {/* Input Section */}
          <Animated.View
            style={[styles.card, { backgroundColor: cardBgColor }]}
          >
            <View style={styles.inputContainer}>
              <Animated.Text
                style={[
                  styles.inputLabel,
                  {
                    color: themeColorAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [
                        lightTheme.actionButtonText,
                        darkTheme.actionButtonText,
                      ],
                    }),
                  },
                ]}
              >
                Enter URL
              </Animated.Text>
              <Animated.View
                style={[
                  styles.input,
                  {
                    backgroundColor: themeColorAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [lightTheme.inputBg, darkTheme.inputBg],
                    }),
                    borderColor: themeColorAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [
                        lightTheme.inputBorder,
                        darkTheme.inputBorder,
                      ],
                    }),
                  },
                ]}
              >
                <TextInput
                  placeholder="https://example.com"
                  placeholderTextColor={theme.textTertiary}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  value={linkInput}
                  onChangeText={setLinkInput}
                  style={[
                    styles.inputText,
                    {
                      color: theme.text,
                    },
                  ]}
                  multiline
                  editable={!isLoading}
                />
              </Animated.View>
              {linkInput.trim().length > 0 && !isLoading && (
                <View style={styles.readyBadge}>
                  <View style={styles.readyDot} />
                  <Text style={styles.readyText}>Ready</Text>
                </View>
              )}
            </View>

            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <Pressable
                accessibilityRole="button"
                onPress={handleGenerate}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.generateButton,
                  { backgroundColor: theme.buttonBg },
                  pressed && styles.buttonPressed,
                  isLoading && styles.buttonDisabled,
                ]}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color={theme.buttonText} />
                ) : (
                  <Text
                    style={[
                      styles.generateButtonText,
                      { color: theme.buttonText },
                    ]}
                  >
                    Generate
                  </Text>
                )}
              </Pressable>
            </Animated.View>
          </Animated.View>

          {/* Results Section */}
          {shortUrl && !isLoading && (
            <Animated.View
              style={[
                styles.resultsSection,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              {/* QR Code with Formation Animation */}
              {/* Separate views: outer for background (non-native), inner for transform (native) */}
              <Animated.View
                style={[
                  styles.qrCard,
                  {
                    backgroundColor: cardBgColor,
                  },
                ]}
              >
                <Animated.View
                  style={{
                    transform: [
                      { scale: qrScaleAnim },
                      { rotateZ: qrRotation },
                    ],
                  }}
                >
                  <Animated.View
                    style={[
                      styles.qrCodeWrapper,
                      {
                        backgroundColor: "#ffffff",
                        borderColor: theme.qrBorder,
                        opacity: qrOpacityAnim,
                        transform: [
                          {
                            scaleY: qrOpacityAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0.3, 1],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <QRCode
                      getRef={(c) => (qrRef.current = c)}
                      value={shortUrl}
                      size={180}
                      backgroundColor="#ffffff"
                      color="#18181b"
                    />
                  </Animated.View>
                  <Animated.Text
                    style={[
                      styles.qrHint,
                      {
                        color: themeColorAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [
                            lightTheme.textTertiary,
                            darkTheme.textTertiary,
                          ],
                        }),
                      },
                    ]}
                  >
                    Scan to open link
                  </Animated.Text>
                </Animated.View>
              </Animated.View>

              {/* URLs Display */}
              <Animated.View
                style={[styles.urlsCard, { backgroundColor: cardBgColor }]}
              >
                <View style={styles.urlItem}>
                  <View style={styles.urlHeader}>
                    <Animated.Text
                      style={[
                        styles.urlLabelText,
                        {
                          color: themeColorAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [
                              lightTheme.textTertiary,
                              darkTheme.textTertiary,
                            ],
                          }),
                        },
                      ]}
                    >
                      Short URL
                    </Animated.Text>
                    <Pressable
                      onPress={handleCopyShort}
                      style={[
                        styles.copyButton,
                        copiedShort && styles.copyButtonActive,
                      ]}
                    >
                      <Text style={styles.copyButtonText}>
                        {copiedShort ? "Copied!" : "Copy"}
                      </Text>
                    </Pressable>
                  </View>
                  <Text
                    selectable
                    style={styles.shortUrlValue}
                    numberOfLines={2}
                  >
                    {shortUrl}
                  </Text>
                </View>

                <Animated.View
                  style={[
                    styles.divider,
                    {
                      backgroundColor: themeColorAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [lightTheme.divider, darkTheme.divider],
                      }),
                    },
                  ]}
                />

                <View style={styles.urlItem}>
                  <View style={styles.urlHeader}>
                    <Animated.Text
                      style={[
                        styles.urlLabelText,
                        {
                          color: themeColorAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [
                              lightTheme.textTertiary,
                              darkTheme.textTertiary,
                            ],
                          }),
                        },
                      ]}
                    >
                      Original URL
                    </Animated.Text>
                    <Pressable
                      onPress={handleCopyOriginal}
                      style={[
                        styles.copyButton,
                        copiedOriginal && styles.copyButtonActive,
                      ]}
                    >
                      <Text style={styles.copyButtonText}>
                        {copiedOriginal ? "Copied!" : "Copy"}
                      </Text>
                    </Pressable>
                  </View>
                  <Text
                    selectable
                    style={styles.originalUrlValue}
                    numberOfLines={2}
                  >
                    {originalUrl}
                  </Text>
                </View>

                <View style={styles.metaInfo}>
                  <Animated.Text
                    style={[
                      styles.metaText,
                      {
                        color: themeColorAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [
                            lightTheme.textTertiary,
                            darkTheme.textTertiary,
                          ],
                        }),
                      },
                    ]}
                  >
                    Code:{" "}
                    <Animated.Text
                      style={[
                        styles.metaBold,
                        {
                          color: themeColorAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [
                              lightTheme.textSecondary,
                              darkTheme.textSecondary,
                            ],
                          }),
                        },
                      ]}
                    >
                      {shortCode}
                    </Animated.Text>
                  </Animated.Text>
                  <Animated.View
                    style={[
                      styles.metaDot,
                      {
                        backgroundColor: themeColorAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [lightTheme.divider, darkTheme.divider],
                        }),
                      },
                    ]}
                  />
                  <Animated.Text
                    style={[
                      styles.metaText,
                      {
                        color: themeColorAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [
                            lightTheme.textTertiary,
                            darkTheme.textTertiary,
                          ],
                        }),
                      },
                    ]}
                  >
                    via {provider}
                  </Animated.Text>
                </View>
              </Animated.View>

              {/* Action Buttons */}
              <View style={styles.actionsRow}>
                <Pressable
                  onPress={handleShare}
                  style={({ pressed }) => [
                    styles.actionButton,
                    {
                      backgroundColor: theme.actionButtonBg,
                      borderColor: theme.actionButtonBorder,
                    },
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.actionButtonText,
                      { color: theme.actionButtonText },
                    ]}
                  >
                    Share
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleDownload}
                  style={({ pressed }) => [
                    styles.actionButton,
                    {
                      backgroundColor: theme.actionButtonBg,
                      borderColor: theme.actionButtonBorder,
                    },
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.actionButtonText,
                      { color: theme.actionButtonText },
                    ]}
                  >
                    Save QR
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleClear}
                  style={({ pressed }) => [
                    styles.actionButton,
                    styles.clearActionButton,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <Text style={styles.clearActionButtonText}>Clear</Text>
                </Pressable>
              </View>
            </Animated.View>
          )}

          {!shortUrl && !isLoading && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>✨</Text>
              <Animated.Text
                style={[
                  styles.emptyText,
                  {
                    color: themeColorAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [
                        lightTheme.textTertiary,
                        darkTheme.textTertiary,
                      ],
                    }),
                  },
                ]}
              >
                Enter a URL above to get started
              </Animated.Text>
            </View>
          )}
        </View>
      </ScrollView>

      <CustomAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        buttons={alert.buttons}
        onDismiss={hideAlert}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  darkModeToggle: {
    position: "absolute",
    top: 48,
    right: 20,
    width: 44,
    height: 44,
    zIndex: 10,
  },
  scrollContent: {
    flexGrow: 1,
    paddingVertical: 32,
  },
  container: {
    padding: 20,
    gap: 20,
  },
  header: {
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
    marginTop: 40,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  iconEmoji: {
    fontSize: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    letterSpacing: 0.1,
  },
  card: {
    borderRadius: 20,
    padding: 20,
    gap: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  inputContainer: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  input: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 15,
    minHeight: 48,
  },
  inputText: {
    fontSize: 15,
  },
  readyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
  },
  readyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#22c55e",
  },
  readyText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#22c55e",
    letterSpacing: 0.3,
  },
  generateButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  generateButtonText: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  resultsSection: {
    gap: 16,
  },
  qrCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  qrCodeWrapper: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  qrHint: {
    fontSize: 12,
    fontWeight: "500",
  },
  urlsCard: {
    borderRadius: 20,
    padding: 20,
    gap: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  urlItem: {
    gap: 8,
  },
  urlHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  urlLabelText: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  copyButton: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: "#f4f4f5",
    borderRadius: 6,
  },
  copyButtonActive: {
    backgroundColor: "#dcfce7",
  },
  copyButtonText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#52525b",
  },
  shortUrlValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#22c55e",
    letterSpacing: 0.1,
  },
  originalUrlValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#3b82f6",
    letterSpacing: 0.1,
  },
  divider: {
    height: 1,
  },
  metaInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingTop: 4,
  },
  metaText: {
    fontSize: 11,
    fontWeight: "500",
  },
  metaBold: {
    fontWeight: "700",
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
  clearActionButton: {
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
  },
  clearActionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#dc2626",
    letterSpacing: 0.1,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 32,
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
