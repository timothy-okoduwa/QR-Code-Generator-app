// components/ThemeSwitcher.tsx
import { useTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useRef } from "react";
import { Animated, Easing, StyleSheet, TouchableOpacity } from "react-native";

export const ThemeSwitcher = () => {
  const { toggleTheme, isDarkMode } = useTheme();

  const rotationAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleToggle = useCallback(() => {
    // Rotation animation
    Animated.sequence([
      Animated.parallel([
        Animated.timing(rotationAnim, {
          toValue: 1,
          duration: 400,
          easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 0.8,
            duration: 200,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 200,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start(() => {
      rotationAnim.setValue(0);
    });

    toggleTheme();
  }, [toggleTheme]);

  const rotation = rotationAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const lightTheme = {
    bg: "#fafafa",
    iconColor: "#18181b",
    border: "#e4e4e7",
  };

  const darkTheme = {
    bg: "#27272a",
    iconColor: "#fafafa",
    border: "#3f3f46",
  };

  const theme = isDarkMode ? darkTheme : lightTheme;

  return (
    <TouchableOpacity
      onPress={handleToggle}
      activeOpacity={0.7}
      style={[
        styles.container,
        {
          backgroundColor: theme.bg,
          borderColor: theme.border,
        },
      ]}
    >
      <Animated.View
        style={{
          transform: [{ rotate: rotation }, { scale: scaleAnim }],
        }}
      >
        <Ionicons
          name={isDarkMode ? "moon" : "sunny"}
          size={20}
          color={theme.iconColor}
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
});
