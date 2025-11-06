// components/CustomAlert.tsx
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";

export interface CustomAlertButton {
  text: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "destructive";
}

interface CustomAlertProps {
  visible: boolean;
  title: string;
  message: string;
  buttons?: CustomAlertButton[];
  onDismiss?: () => void;
  type?: "success" | "error" | "info" | "warning";
}

const { width } = Dimensions.get("window");

export const CustomAlert: React.FC<CustomAlertProps> = ({
  visible,
  title,
  message,
  buttons = [{ text: "OK" }],
  onDismiss,
  type = "info",
}) => {
  const { isDarkMode } = useTheme();

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(50)).current;
  const iconRotateAnim = useRef(new Animated.Value(0)).current;
  const buttonSlideAnim = useRef(new Animated.Value(100)).current;

  useEffect(() => {
    if (visible) {
      // Staggered animation sequence
      Animated.sequence([
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(slideUpAnim, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(iconRotateAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(buttonSlideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const getIcon = () => {
    switch (type) {
      case "success":
        return "✓";
      case "error":
        return "✕";
      case "warning":
        return "⚠";
      default:
        return "ℹ";
    }
  };

  const getIconColor = () => {
    switch (type) {
      case "success":
        return "#10b981";
      case "error":
        return "#ef4444";
      case "warning":
        return "#f59e0b";
      default:
        return "#3b82f6";
    }
  };

  const handleButtonPress = (button: CustomAlertButton) => {
    button.onPress?.();
    onDismiss?.();
  };

  const iconRotation = iconRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // Theme colors
  const theme = {
    alertBg: isDarkMode ? "#18181b" : "#ffffff",
    titleColor: isDarkMode ? "#fafafa" : "#0f172a",
    messageColor: isDarkMode ? "#a1a1aa" : "#64748b",
    defaultButtonBg: isDarkMode ? "#2563eb" : "#2563eb",
    defaultButtonText: "#ffffff",
    cancelButtonBg: isDarkMode ? "#27272a" : "#f1f5f9",
    cancelButtonText: isDarkMode ? "#d4d4d8" : "#475569",
    destructiveButtonBg: isDarkMode ? "#450a0a" : "#fee2e2",
    destructiveButtonText: isDarkMode ? "#fca5a5" : "#dc2626",
  };

  return (
    <Modal transparent visible={visible} animationType="none">
      <Animated.View
        style={[
          styles.overlay,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        <Pressable style={styles.backdrop} onPress={onDismiss} />
        <Animated.View
          style={[
            styles.alertContainer,
            {
              backgroundColor: theme.alertBg,
              transform: [{ scale: scaleAnim }, { translateY: slideUpAnim }],
            },
          ]}
        >
          {/* Animated Icon */}
          <Animated.View
            style={[
              styles.iconContainer,
              {
                backgroundColor: getIconColor() + "15",
                transform: [{ rotate: iconRotation }],
              },
            ]}
          >
            <Animated.Text
              style={[
                styles.icon,
                {
                  color: getIconColor(),
                  transform: [
                    {
                      scale: iconRotateAnim.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [0, 1.1, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              {getIcon()}
            </Animated.Text>
          </Animated.View>

          {/* Title */}
          <Animated.Text
            style={[
              styles.title,
              {
                color: theme.titleColor,
                opacity: fadeAnim,
                transform: [
                  {
                    translateY: slideUpAnim.interpolate({
                      inputRange: [0, 50],
                      outputRange: [0, 20],
                    }),
                  },
                ],
              },
            ]}
          >
            {title}
          </Animated.Text>

          {/* Message */}
          <Animated.Text
            style={[
              styles.message,
              {
                color: theme.messageColor,
                opacity: fadeAnim,
                transform: [
                  {
                    translateY: slideUpAnim.interpolate({
                      inputRange: [0, 50],
                      outputRange: [0, 10],
                    }),
                  },
                ],
              },
            ]}
          >
            {message}
          </Animated.Text>

          {/* Animated Buttons */}
          <Animated.View
            style={[
              styles.buttonContainer,
              {
                transform: [
                  {
                    translateY: buttonSlideAnim.interpolate({
                      inputRange: [0, 100],
                      outputRange: [0, 30],
                    }),
                  },
                ],
              },
            ]}
          >
            {buttons.map((button, index) => {
              const getButtonStyle = () => {
                if (button.style === "cancel") {
                  return {
                    backgroundColor: theme.cancelButtonBg,
                    color: theme.cancelButtonText,
                  };
                }
                if (button.style === "destructive") {
                  return {
                    backgroundColor: theme.destructiveButtonBg,
                    color: theme.destructiveButtonText,
                  };
                }
                return {
                  backgroundColor: theme.defaultButtonBg,
                  color: theme.defaultButtonText,
                };
              };

              const buttonStyle = getButtonStyle();

              return (
                <Animated.View
                  key={index}
                  style={[
                    {
                      flex: 1,
                      transform: [
                        {
                          scaleY: buttonSlideAnim.interpolate({
                            inputRange: [0, 100],
                            outputRange: [1, 0.8],
                          }),
                        },
                      ],
                    },
                    index > 0 && { marginLeft: 12 },
                  ]}
                >
                  <Pressable
                    onPress={() => handleButtonPress(button)}
                    style={({ pressed }) => [
                      styles.button,
                      { backgroundColor: buttonStyle.backgroundColor },
                      pressed && styles.buttonPressed,
                      buttons.length === 1 && styles.singleButton,
                    ]}
                  >
                    <Text
                      style={[styles.buttonText, { color: buttonStyle.color }]}
                    >
                      {button.text || "OK"}
                    </Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  alertContainer: {
    width: width - 80,
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  icon: {
    fontSize: 32,
    fontWeight: "700",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  buttonContainer: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  button: {
    paddingVertical: 25,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  singleButton: {
    flex: 1,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: -17,
    paddingVertical: 25,
    paddingHorizontal: 20,
  },
});
