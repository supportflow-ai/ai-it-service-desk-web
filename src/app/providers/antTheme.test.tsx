import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, render, screen } from '@testing-library/react';
import { theme } from 'antd';
import { afterEach, expect, it, vi } from 'vitest';
import { AppProviders } from './AppProviders';
import { getAntTheme } from './antTheme';

const css = readFileSync(resolve('src/app/styles/tokens.css'), 'utf8');
const modes = ['light', 'dark'] as const;
const cssToAnt = {
  '--surface-page': 'colorBgLayout',
  '--surface-raised': 'colorBgContainer',
  '--surface-elevated': 'colorBgElevated',
  '--surface-subtle': 'colorFillAlter',
  '--surface-hover': 'controlItemBgHover',
  '--text-primary': 'colorText',
  '--text-muted': 'colorTextSecondary',
  '--text-subtle': 'colorTextPlaceholder',
  '--border-default': 'colorBorderSecondary',
  '--border-strong': 'colorBorder',
  '--action-primary': 'colorPrimary',
  '--action-primary-hover': 'colorPrimaryHover',
  '--action-primary-active': 'colorPrimaryActive',
  '--action-primary-soft': 'colorPrimaryBg',
  '--on-primary': 'colorTextLightSolid',
  '--focus-ring': 'controlOutline',
  '--status-success-text': 'colorSuccess',
  '--status-success-bg': 'colorSuccessBg',
  '--status-warning-text': 'colorWarning',
  '--status-warning-bg': 'colorWarningBg',
  '--status-danger-text': 'colorError',
  '--status-danger-hover': 'colorErrorHover',
  '--status-danger-active': 'colorErrorActive',
  '--status-danger-bg': 'colorErrorBg',
  '--status-info-text': 'colorInfo',
  '--status-info-bg': 'colorInfoBg',
  '--shadow-raised': 'boxShadowTertiary',
  '--shadow-overlay': 'boxShadowSecondary',
} as const;

function luminance(color: string) {
  const linearize = (hex: string) => {
    const channel = Number.parseInt(hex, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };

  const red = linearize(color.slice(1, 3));
  const green = linearize(color.slice(3, 5));
  const blue = linearize(color.slice(5, 7));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function expectContrast(text: string, background: string, minimum: number) {
  const first = luminance(text);
  const second = luminance(background);
  const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);

  expect(ratio, `${text} trên ${background}`).toBeGreaterThanOrEqual(minimum);
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
});

it.each(modes)('keeps %s Ant Design tokens aligned with CSS and meets contrast targets', (mode) => {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  try {
    const selector = mode === 'light' ? ':root' : ':root[data-theme="dark"]';
    const rules = Array.from(style.sheet?.cssRules ?? []).filter(
      (candidate): candidate is CSSStyleRule => 'selectorText' in candidate,
    );
    const rootRule = rules.find((candidate) => candidate.selectorText === ':root');
    const rule = rules.find((candidate) => candidate.selectorText === selector);
    expect(rootRule).toBeDefined();
    expect(rule).toBeDefined();
    const token = theme.getDesignToken(getAntTheme(mode, false));
    const cssValue = (name: string) => rule?.style.getPropertyValue(name).trim() ?? '';
    const rootValue = (name: string) => rootRule?.style.getPropertyValue(name).trim() ?? '';

    for (const [cssToken, antToken] of Object.entries(cssToAnt)) {
      expect(token[antToken], cssToken).toBe(cssValue(cssToken));
    }

    const surfaces = [token.colorBgLayout, token.colorBgContainer, token.colorBgElevated, token.colorFillAlter, token.controlItemBgHover];
    for (const surface of surfaces) {
      for (const ink of [token.colorText, token.colorTextSecondary, token.colorTextPlaceholder, token.colorLink, token.colorLinkHover, token.colorError, token.colorErrorHover, token.colorErrorActive]) {
        expectContrast(ink, surface, 4.5);
      }
      expectContrast(token.controlOutline, surface, 3);
      expectContrast(token.colorBorder, surface, 3);
      expectContrast(cssValue('--accent-ink'), surface, 4.5);
    }

    for (const fill of [token.colorPrimary, token.colorPrimaryHover, token.colorPrimaryActive, token.colorError, token.colorErrorHover, token.colorErrorActive, token.colorBgSpotlight]) {
      expectContrast(token.colorTextLightSolid, fill, 4.5);
    }

    expectContrast(token.colorPrimary, token.colorPrimaryBg, 4.5);
    expectContrast(token.colorInfo, token.colorPrimaryBg, 4.5);
    expectContrast(token.colorSuccess, token.colorSuccessBg, 4.5);
    expectContrast(token.colorWarning, token.colorWarningBg, 4.5);
    expectContrast(token.colorError, token.colorErrorBg, 4.5);
    expectContrast(token.colorInfo, token.colorInfoBg, 4.5);
    expectContrast(token.colorTextSecondary, token.colorFillAlter, 4.5);
    expectContrast(cssValue('--on-accent'), cssValue('--accent'), 4.5);
    expectContrast(cssValue('--on-accent'), cssValue('--accent-hover'), 4.5);
    expectContrast(cssValue('--accent-ink'), cssValue('--accent-soft'), 4.5);
    expectContrast(cssValue('--cta-text'), cssValue('--cta-bg'), 4.5);
    expectContrast(cssValue('--cta-text'), cssValue('--cta-hover'), 4.5);
    expectContrast(rootValue('--palette-ink'), rootValue('--palette-mint'), 4.5);
    expectContrast(rootValue('--palette-ink'), rootValue('--palette-sky'), 4.5);
    expectContrast(rootValue('--palette-ink'), rootValue('--palette-coral'), 4.5);
    expect(token.borderRadius).toBe(Number.parseInt(rootValue('--radius-base'), 10));
    expect(token.borderRadiusSM).toBe(Number.parseInt(rootValue('--radius-sm'), 10));
    expect(token.borderRadiusLG).toBe(Number.parseInt(rootValue('--radius-lg'), 10));
    expect(token.controlOutlineWidth).toBe(Number.parseInt(rootValue('--focus-width'), 10));
    expect(token.fontFamily).toBe(rootValue('--font-body'));
    expect(token.fontFamilyCode).toBe(rootValue('--font-mono'));

    const config = getAntTheme(mode, false);
    expect(config.components?.Button?.controlHeight).toBe(36);
    expect(config.components?.Input?.controlHeight).toBe(36);
    expect(config.components?.Select?.controlHeight).toBe(36);
    expect(config.components?.DatePicker?.controlHeight).toBe(36);
    expect(config.components?.Radio?.controlHeight).toBe(36);
    expect(config.components?.Tag?.defaultBg).toBe(cssValue('--surface-subtle'));
    expect(config.components?.Tag?.defaultColor).toBe(cssValue('--text-muted'));
    expect(config.components?.Tag?.colorBorder).toBe(cssValue('--border-default'));
    expect(config.components?.Tag?.borderRadiusSM).toBe(Number.parseInt(rootValue('--radius-sm'), 10));
    expect(config.components?.Card?.borderRadiusLG).toBe(Number.parseInt(rootValue('--radius-lg'), 10));
    expect(config.components?.Card?.colorBorderSecondary).toBe(cssValue('--border-default'));
    expect(config.components?.Modal?.borderRadiusLG).toBe(Number.parseInt(rootValue('--radius-lg'), 10));
    expect(config.components?.Modal?.contentBg).toBe(cssValue('--surface-elevated'));
    expectContrast(
      String(config.components?.Radio?.buttonSolidCheckedColor),
      String(config.components?.Radio?.buttonSolidCheckedBg),
      4.5,
    );
    expectContrast(
      String(config.components?.Tag?.defaultColor),
      String(config.components?.Tag?.defaultBg),
      4.5,
    );
  } finally {
    style.remove();
  }
});

it('keeps source Futami × Linear palette primitives locked to approved hex values', () => {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  try {
    const rule = Array.from(style.sheet?.cssRules ?? []).find(
      (candidate): candidate is CSSStyleRule => 'selectorText' in candidate && candidate.selectorText === ':root',
    );
    expect(rule).toBeDefined();
    const cssValue = (name: string) => rule?.style.getPropertyValue(name).trim() ?? '';
    expect(cssValue('--palette-cream')).toBe('#fffefa');
    expect(cssValue('--palette-ink')).toBe('#202421');
    expect(cssValue('--palette-green')).toBe('#216647');
    expect(cssValue('--palette-cta')).toBe('#205d43');
    expect(cssValue('--palette-yellow')).toBe('#ffdc66');
    expect(cssValue('--palette-mint')).toBe('#9cd9b4');
    expect(cssValue('--palette-pale-cream')).toBe('#f4f8ed');
    expect(cssValue('--palette-pale-mint')).toBe('#ecf5ec');
    expect(cssValue('--palette-sky')).toBe('#84c7ef');
    expect(cssValue('--palette-coral')).toBe('#ff9387');
  } finally {
    style.remove();
  }
});

function MotionProbe() {
  const { token } = theme.useToken();
  return <output>{token.motion ? `${token.motionDurationFast} / ${token.motionDurationMid}` : 'reduce'}</output>;
}

it('updates the applied Ant Design motion when the system preference changes', () => {
  const nativeMatchMedia = window.matchMedia;
  const query = Object.assign(new EventTarget(), { matches: true });
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => (
    media === '(prefers-reduced-motion: reduce)' ? query as unknown as MediaQueryList : nativeMatchMedia(media)
  ));

  const { unmount } = render(<AppProviders><MotionProbe /></AppProviders>);
  expect(screen.getByText('reduce')).toBeInTheDocument();

  act(() => {
    query.matches = false;
    query.dispatchEvent(new Event('change'));
  });
  expect(screen.getByText('140ms / 220ms')).toBeInTheDocument();

  const unsubscribe = vi.spyOn(query, 'removeEventListener');
  unmount();
  expect(unsubscribe).toHaveBeenCalledWith('change', expect.any(Function));
});

it('falls back safely when matchMedia returns undefined for reduced motion', () => {
  const spy = vi.spyOn(window, 'matchMedia').mockReturnValue(undefined as unknown as MediaQueryList);
  try {
    render(<AppProviders><MotionProbe /></AppProviders>);
    expect(screen.getByText('140ms / 220ms')).toBeInTheDocument();
  } finally {
    spy.mockRestore();
  }
});
