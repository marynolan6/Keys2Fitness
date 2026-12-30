import type { TextStyle } from "react-native";

export const colors = {
  background: "#F6FAFC",
  backgroundMiddle: "#EFF5F8",
  backgroundEnd: "#E3EDF2",
  lake: "#CDE3EE",
  lakeDeep: "#287094",
  surface: "#FFFFFF",
  surfaceMuted: "#E6F0F5",
  primary: "#267298",
  primaryDark: "#176992",
  primaryDeep: "#125475",
  pressTint: "#1769921C",
  text: "#152F3C",
  textMuted: "#46606D",
  border: "#CADAE2",
  controlBorder: "#708691",
  achieved: "#216B46",
  achievedDeep: "#0B3B23",
  achievedMuted: "#E3F3EB",
  danger: "#A93E3E",
  dangerMuted: "#FBE8E8",
  overlay: "rgba(23, 37, 44, 0.58)",
} as const;

// Sample smoothstep at eighths. Keep each stop on the same 200° hue, including the near-whites.
const skyToLake = ["#F5F9FB", "#F0F6F9", "#E9F3F8", "#E2EEF4", "#DAEAF2", "#D3E7F1"] as const;
const screenStops = [colors.background, "#F5F9FB", "#F4F8FA", "#F0F6F9", "#ECF4F8", "#E9F1F5", "#E5EFF4", "#E4EEF3", colors.backgroundEnd] as const;

export const gradients = {
  screen: { colors: screenStops },
  home: {
    colors: [colors.lake, "#CEE4EF", ...skyToLake.slice().reverse(), ...screenStops],
  },
  welcome: {
    colors: [colors.background, ...skyToLake, "#CEE4EF", colors.lake,
      "#C6DEEA", "#B3D1E0", "#99BFD2", "#7AAAC2", "#5C94B0", "#4282A2", "#2F7598", colors.lakeDeep],
    locations: [0, .08, .16, .24, .32, .40, .48, .56, .64, .685, .73, .775, .82, .865, .91, .955, 1],
  },
} as const;

export const shadows = {
  card: "2px 4px 12px rgba(0, 0, 0, 0.08)",
  hover: "2px 4px 16px rgba(0, 0, 0, 0.16)",
  legacyElevation: 2,
} as const;

export const motion = {
  pressScale: 0.97, pressIn: 80, release: 140, pulse: 340,
  hoverScale: 1.01, hover: 300, progress: 150, progressReveal: 650, goalRingReveal: 950, expand: 230, menu: 300, exit: 170,
} as const;

export const buttonLabel = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.85 } as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  control: 10,
  button: 12,
  card: 18,
  pill: 999,
} as const;

export const typography = {
  caption: 12,
  body: 16,
  bodyLineHeight: 23,
  label: 15,
  heading: 22,
  title: 30,
} as const;

export const textStyles = {
  page: { fontSize: typography.title, lineHeight: 37, fontWeight: "700", color: colors.text },
  section: { fontSize: typography.heading, lineHeight: 28, fontWeight: "600", color: colors.text },
  metric: { fontSize: typography.heading, lineHeight: 28, fontWeight: "700", fontVariant: ["tabular-nums"], color: colors.text },
  body: { fontSize: typography.body, lineHeight: typography.bodyLineHeight, fontWeight: "400", color: colors.text },
  label: { fontSize: typography.label, lineHeight: 20, fontWeight: "600", color: colors.text },
  meta: { fontSize: 14, lineHeight: 20, fontWeight: "400", color: colors.textMuted },
  eyebrow: { fontSize: typography.caption, lineHeight: 17, fontWeight: "700", letterSpacing: 0.8, color: colors.primaryDeep },
} satisfies Record<string, TextStyle>;

export const actionColors = {
  primary: { fill: colors.primaryDark, ink: colors.surface, pressed: colors.primaryDeep },
  secondary: { fill: colors.surfaceMuted, ink: colors.primaryDeep, pressed: colors.border },
  danger: { fill: colors.danger, ink: colors.surface, pressed: "#862E2E" },
  success: { fill: colors.achieved, ink: colors.surface, pressed: colors.achieved },
  disabled: { fill: colors.surfaceMuted, ink: colors.textMuted, pressed: colors.surfaceMuted },
} as const;

// Use the app window width (dp) and system font scale, not physical screen pixels.
// Keep actions full-width when two columns would leave too little room for text.
export const layout = {
  compactWidth: 390,
  largeFontScale: 1.3,
  minTouchTarget: 48,
  maxContentWidth: 600,
  twoColumnWidth: 760,
  workspaceWidth: 960,
} as const;

export function isCompactLayout(width: number, fontScale: number): boolean {
  return width < layout.compactWidth || fontScale >= layout.largeFontScale;
}

export const pageContent = {
  width: "100%", maxWidth: layout.maxContentWidth + spacing.md * 2, alignSelf: "center",
  padding: spacing.md, gap: spacing.md,
} as const;

export const branding = {
  headerMark: 40,
  headerWordmark: 18,
  welcomeMark: 80,
  compactWelcomeMark: 64,
  wordmarkTracking: 1,
} as const;

// Shared bottom navigation standard for both client and coach layouts.
// Render through AppTabBar so role-specific destinations never fork the design.
export const navigation = {
  inactiveTint: "#60727B",
  barMinHeight: layout.minTouchTarget + spacing.lg,
  menuMaxWidth: 288,
  minLabeledWidth: 336, // Four one-line tab captions and the center button at normal text size.
  pillRadius: radii.pill,
  bottomGap: spacing.lg,
  badgeSize: 18,
  badgeTextSize: 10,
  actionSize: layout.minTouchTarget + spacing.sm,
  actionRadius: (layout.minTouchTarget + spacing.sm) / 2,
  actionColor: colors.primaryDeep,
  actionPressedColor: colors.primaryDark,
} as const;

export const theme = {
  colors,
  gradients,
  shadows,
  motion,
  buttonLabel,
  pageContent,
  spacing,
  radii,
  typography,
  textStyles,
  actionColors,
  layout,
  branding,
  navigation,
} as const;
