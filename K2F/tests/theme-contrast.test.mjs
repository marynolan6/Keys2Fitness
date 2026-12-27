import test from "node:test";
import assert from "node:assert/strict";
import { actionColors, colors, gradients, navigation } from "../src/theme.ts";

function rgb(hex) {
  return hex.slice(1).match(/../g).map((part) => parseInt(part, 16));
}

function luminance(color) {
  const channels = (typeof color === "string" ? rgb(color) : color)
    .map((value) => value / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

test("action labels remain legible on both their resting and pressed colors", () => {
  assert.ok(contrast(actionColors.success.ink, colors.achievedDeep) >= 4.5, "Saved at the peak of the pulse");
  for (const [role, { ink, fill, pressed }] of Object.entries(actionColors)) {
    for (const surface of [fill, pressed]) assert.ok(contrast(ink, surface) >= 4.5, `${role}: ${ink} on ${surface}`);
  }
});

test("menu, inbox and option labels stay readable at the peak of the press tint", () => {
  const tint = rgb(colors.pressTint);
  const alpha = tint[3] / 255;
  assert.ok(alpha > 0 && alpha < 1);
  for (const fill of [colors.surface, colors.background, colors.surfaceMuted]) {
    const peak = rgb(fill).map((channel, i) => Math.round(channel * (1 - alpha) + tint[i] * alpha));
    const labels = [colors.text, colors.textMuted, colors.primaryDeep];
    if (fill === colors.surface) labels.push(colors.primary, colors.primaryDark);
    for (const ink of labels) assert.ok(contrast(ink, peak) >= 4.5, `${ink} on tinted ${fill}`);
  }
});

test("supporting text remains legible across the home and working gradients", () => {
  for (const fill of [...gradients.home.colors, ...gradients.screen.colors]) {
    for (const ink of [colors.textMuted, colors.primaryDark, colors.danger]) {
      assert.ok(contrast(ink, fill) >= 4.5, `${ink} on ${fill}`);
    }
  }
});

test("validation messages and input boundaries stay visible on tinted forms", () => {
  for (const fill of [colors.surface, colors.background, colors.surfaceMuted, colors.dangerMuted]) {
    assert.ok(contrast(colors.danger, fill) >= 4.5, `error on ${fill}`);
    assert.ok(contrast(colors.controlBorder, fill) >= 3, `input border on ${fill}`);
  }
});

test("blue shades and gradient stops keep the brand hue and valid stop order", () => {
  const shades = [colors.primary, colors.primaryDark, colors.primaryDeep, colors.pressTint, colors.text,
    colors.textMuted, colors.backgroundMiddle, colors.surfaceMuted, colors.border, colors.controlBorder, navigation.inactiveTint];
  for (const gradient of Object.values(gradients)) {
    shades.push(...gradient.colors);
    if (gradient.locations) {
      assert.equal(gradient.locations.length, gradient.colors.length);
      assert.equal(gradient.locations[0], 0);
      assert.equal(gradient.locations.at(-1), 1);
      gradient.locations.slice(1).forEach((stop, i) => assert.ok(stop > gradient.locations[i]));
    }
  }
  for (const shade of new Set(shades)) {
    const [r, g, b] = rgb(shade);
    assert.ok(r < g && g < b && 3 * (g - r) === 2 * (b - r), `${shade} is not 200° blue`);
  }
});

test("both roles' tab labels and quick-access plus have contrast on their resting and pressed fills", () => {
  for (const [ink, fill] of [[navigation.inactiveTint, colors.surface], [colors.primaryDark, colors.surface],
    [colors.primaryDeep, colors.surfaceMuted], [colors.surface, navigation.actionColor], [colors.surface, navigation.actionPressedColor]]) {
    assert.ok(contrast(ink, fill) >= 4.5, `${ink} on ${fill}`);
  }
});
