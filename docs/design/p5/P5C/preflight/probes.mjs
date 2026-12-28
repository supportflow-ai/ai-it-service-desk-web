/**
 * Browser-side DOM probes injected via page.evaluate / addScriptTag.
 * Measures:
 * - Page, inner-card, and table overflow (distinguishing intentional horizontal table scroll)
 * - Actual rendered RGB/RGBA color & WCAG contrast (text >= 4.5, large text / border / focus ring >= 3.0)
 * - Focus-visible styles
 * - Reduced motion transitions/animations
 * - Route identity (expectedPath, actualPath, heading, data-theme, theme-color meta)
 */

export const CONTRAST_HELPER_SOURCE = `
(() => {
  function parseRgba(input) {
    if (!input || input === 'transparent') return [0, 0, 0, 0];
    const m = input.match(/rgba?\\((\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?)(?:,\\s*(\\d+(?:\\.\\d+)?))?\\)/);
    if (!m) return [0, 0, 0, 0];
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  }
  function blendOver(fg, bg) {
    const a = fg[3];
    return [
      fg[0] * a + bg[0] * (1 - a),
      fg[1] * a + bg[1] * (1 - a),
      fg[2] * a + bg[2] * (1 - a),
      1,
    ];
  }
  function effectiveBg(el) {
    let cur = el;
    const stack = [];
    while (cur && cur.nodeType === 1) {
      const bg = parseRgba(getComputedStyle(cur).backgroundColor);
      if (bg[3] > 0) stack.push(bg);
      if (bg[3] === 1) break;
      cur = cur.parentElement;
    }
    let acc = [255, 255, 255, 1];
    for (let i = stack.length - 1; i >= 0; i--) acc = blendOver(stack[i], acc);
    return acc;
  }
  function relLum(rgb) {
    const ch = rgb.slice(0, 3).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  function ratio(c1, c2) {
    const l1 = relLum(c1);
    const l2 = relLum(c2);
    return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
  }
  function rgbString(rgb) {
    return 'rgb(' + rgb.slice(0, 3).map(Math.round).join(', ') + ')';
  }
  function snapshot(el) {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const fg = parseRgba(cs.color);
    const bgSelf = parseRgba(cs.backgroundColor);
    const parentBg = effectiveBg(el.parentElement);
    const fill = bgSelf[3] > 0 ? blendOver(bgSelf, parentBg) : parentBg;
    const border = blendOver(parseRgba(cs.borderTopColor), fill);
    const outline = blendOver(parseRgba(cs.outlineColor), parentBg);
    const rect = el.getBoundingClientRect();
    const fontSizePx = parseFloat(cs.fontSize);
    const fontWeight = parseInt(cs.fontWeight, 10) || 400;
    const isLargeText = fontSizePx >= 24 || (fontWeight >= 700 && fontSizePx >= 18.66);
    const textThreshold = isLargeText ? 3.0 : 4.5;
    const textRatio = ratio(blendOver(fg, fill), fill);
    return {
      tag: el.tagName,
      text: (el.textContent || '').trim().slice(0, 60),
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      fillRgb: rgbString(fill),
      parentBgRgb: rgbString(parentBg),
      borderColor: cs.borderTopColor,
      borderWidth: cs.borderTopWidth,
      outlineStyle: cs.outlineStyle,
      outlineWidth: cs.outlineWidth,
      outlineColor: cs.outlineColor,
      outlineOffset: cs.outlineOffset,
      focusVisible: el.matches(':focus-visible'),
      fontSizePx,
      fontWeight,
      isLargeText,
      textRatio,
      textThreshold,
      textContrastPass: textRatio >= textThreshold,
      borderVsFill: ratio(border, fill),
      borderVsParent: ratio(border, parentBg),
      ringVsParent: cs.outlineStyle !== 'none' ? ratio(outline, parentBg) : null,
      rect: { left: rect.left, right: rect.right, width: rect.width, top: rect.top, bottom: rect.bottom, height: rect.height },
    };
  }
  window.__p5cContrast = { parseRgba, blendOver, effectiveBg, relLum, ratio, rgbString, snapshot };
})();
`;

export async function injectContrastHelper(page) {
  await page.addScriptTag({ content: CONTRAST_HELPER_SOURCE });
}

export async function probeLayoutAndIdentity(page) {
  return page.evaluate(() => {
    const innerWidth = window.innerWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    const pageOverflow = scrollWidth > innerWidth;

    const cardOverflows = [];
    for (const card of document.querySelectorAll('.ant-card')) {
      const cr = card.getBoundingClientRect();
      if (cr.width === 0 || cr.height === 0) continue;
      // Ignore horizontal scroll tables intentionally living inside .ant-table-content / .ant-table-body
      const cardScrollOverflow = card.scrollWidth > card.clientWidth + 1;
      const offendingChildren = [];
      for (const el of card.querySelectorAll('.ant-tag, .ant-btn, h1, h2, h3, p, a, input, select')) {
        if (el.closest('.ant-table-content, .ant-table-body')) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > cr.right + 1.5) {
          offendingChildren.push({
            tag: el.tagName,
            className: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
            text: (el.textContent || '').trim().slice(0, 50),
            childRight: Math.round(r.right * 100) / 100,
            cardRight: Math.round(cr.right * 100) / 100,
          });
        }
      }
      if (cardScrollOverflow || offendingChildren.length > 0) {
        cardOverflows.push({
          title: card.querySelector('.ant-card-head-title')?.textContent?.trim() ?? null,
          cardScrollWidth: card.scrollWidth,
          cardClientWidth: card.clientWidth,
          offendingChildren: offendingChildren.slice(0, 10),
        });
      }
    }

    const tables = [];
    for (const wrapper of document.querySelectorAll('.ant-table-wrapper')) {
      const scroller = wrapper.querySelector('.ant-table-content, .ant-table-body');
      if (!scroller) continue;
      const cs = getComputedStyle(scroller);
      const overflowsX = scroller.scrollWidth > scroller.clientWidth + 1;
      const intentionalHorizontalScroll = overflowsX && (cs.overflowX === 'auto' || cs.overflowX === 'scroll');
      const headers = [...wrapper.querySelectorAll('thead th')].map((th) => th.textContent?.trim() || '').filter(Boolean);
      tables.push({
        className: typeof wrapper.closest('.ant-table')?.className === 'string' ? wrapper.closest('.ant-table').className.slice(0, 80) : '',
        overflowX: cs.overflowX,
        scrollWidth: scroller.scrollWidth,
        clientWidth: scroller.clientWidth,
        overflowsX,
        intentionalHorizontalScroll,
        tabIndex: scroller.getAttribute('tabindex'),
        columnCount: headers.length,
        lastColumn: headers[headers.length - 1] ?? null,
      });
    }

    const headingEl = document.querySelector('h1, h2, .ant-result-title');
    return {
      actualPath: window.location.pathname,
      actualSearch: window.location.search,
      title: document.title,
      heading: headingEl?.textContent?.trim() ?? null,
      bodyTextLength: document.body.innerText.trim().length,
      theme: document.documentElement.getAttribute('data-theme'),
      metaThemeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null,
      innerWidth,
      scrollWidth,
      pageOverflow,
      cardOverflows,
      tables,
      unexpectedTableOverflows: tables.filter((t) => t.overflowsX && !t.intentionalHorizontalScroll),
    };
  });
}

export async function probeContrastSample(page, rootSelector = 'main') {
  await injectContrastHelper(page);
  return page.evaluate((selector) => {
    const h = window.__p5cContrast;
    const root = document.querySelector(selector) || document.body;
    const nodes = root.querySelectorAll('h1,h2,h3,h4,p,span,a,button,label,li,th,td,dt,dd,.ant-statistic-content-value,.ant-card-head-title');
    let checked = 0;
    let minRatio = Infinity;
    const failures = [];
    for (const el of nodes) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (el.closest('[aria-hidden="true"], button:disabled, .ant-btn-disabled, [aria-disabled="true"]')) continue;
      const directText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (!directText) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.8) continue;
      const snap = h.snapshot(el);
      if (!snap) continue;
      checked++;
      if (snap.textRatio < minRatio) minRatio = snap.textRatio;
      if (!snap.textContrastPass) {
        failures.push({
          tag: snap.tag,
          text: snap.text,
          ratio: snap.textRatio,
          threshold: snap.textThreshold,
          color: snap.color,
          bg: snap.fillRgb,
        });
      }
    }
    return {
      checked,
      minRatio: minRatio === Infinity ? null : minRatio,
      failureCount: failures.length,
      failures: failures.slice(0, 20),
    };
  }, rootSelector);
}

export async function probeReducedMotion(page) {
  return page.evaluate(() => {
    const els = [...document.querySelectorAll('*')];
    let nonZeroTransitionDuration = 0;
    let nonZeroTransitionDelay = 0;
    let nonZeroAnimationDuration = 0;
    let nonZeroAnimationDelay = 0;
    const animationNames = new Set();
    const scrollBehaviors = new Set();
    const isZero = (v) => v.split(',').every((p) => parseFloat(p.trim()) === 0);
    for (const el of els) {
      const cs = getComputedStyle(el);
      if (!isZero(cs.transitionDuration)) nonZeroTransitionDuration++;
      if (!isZero(cs.transitionDelay)) nonZeroTransitionDelay++;
      if (!isZero(cs.animationDuration)) nonZeroAnimationDuration++;
      if (!isZero(cs.animationDelay)) nonZeroAnimationDelay++;
      animationNames.add(cs.animationName);
      scrollBehaviors.add(cs.scrollBehavior);
    }
    const rootStyle = getComputedStyle(document.documentElement);
    return {
      elementCount: els.length,
      motionFastVar: rootStyle.getPropertyValue('--motion-fast').trim(),
      motionBaseVar: rootStyle.getPropertyValue('--motion-base').trim(),
      nonZeroTransitionDuration,
      nonZeroTransitionDelay,
      nonZeroAnimationDuration,
      nonZeroAnimationDelay,
      animationNames: [...animationNames],
      scrollBehaviors: [...scrollBehaviors],
      pass: nonZeroTransitionDuration === 0 && nonZeroAnimationDuration === 0,
    };
  });
}

/**
 * Checks intentional horizontal scrolling and keyboard reachability of the last column
 * on every Ant Design table inside the current page at 1366x768.
 */
export async function probeTableKeyboardScroll(page, targetLabel) {
  const count = await page.locator('.ant-table-wrapper').count();
  const reports = [];

  for (let i = 0; i < count; i++) {
    const wrapper = page.locator('.ant-table-wrapper').nth(i);
    const meta = await wrapper.evaluate((el) => {
      const scroller = el.querySelector('.ant-table-content, .ant-table-body');
      if (!scroller) return null;
      const cs = getComputedStyle(scroller);
      const headers = [...el.querySelectorAll('thead th')];
      const lastTh = headers[headers.length - 1] ?? null;
      const sr = scroller.getBoundingClientRect();
      const lr = lastTh ? lastTh.getBoundingClientRect() : null;
      const cardTitle = el.closest('.ant-card')?.querySelector('.ant-card-head-title')?.textContent?.trim() ?? null;
      const sectionTitle = el.closest('.rp-subtable')?.querySelector('.rp-subtable-title')?.textContent?.trim() ?? null;
      return {
        cardTitle,
        sectionTitle,
        overflowX: cs.overflowX,
        scrollWidth: scroller.scrollWidth,
        clientWidth: scroller.clientWidth,
        needsScroll: scroller.scrollWidth > scroller.clientWidth + 1,
        intentionalHorizontalScroll: (cs.overflowX === 'auto' || cs.overflowX === 'scroll'),
        scrollLeftBefore: scroller.scrollLeft,
        containerTabIndex: scroller.getAttribute('tabindex'),
        columnCount: headers.length,
        lastColumnHeader: lastTh?.textContent?.trim() ?? null,
        lastHeaderVisibleBefore: lr ? lr.right <= sr.right + 1 : false,
        focusableCountInside: el.querySelectorAll('a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])').length,
      };
    });
    if (!meta) continue;

    let focusAttempt = null;
    let scrollLeftAfter = meta.scrollLeftBefore;
    let lastHeaderVisibleAfter = meta.lastHeaderVisibleBefore;
    let scrolledByKeyboard = false;
    let arrowRightPresses = 0;

    if (meta.needsScroll) {
      const scrollerLoc = wrapper.locator('.ant-table-content, .ant-table-body').first();
      // Step 1: check native keyboard focusability of the scroll container (no forced tabindex mutation).
      focusAttempt = await scrollerLoc.evaluate((el) => {
        el.focus();
        return {
          focusedDirectly: document.activeElement === el,
          activeTag: document.activeElement?.tagName ?? null,
        };
      });

      if (focusAttempt.focusedDirectly) {
        const maxPresses = Math.max(12, Math.ceil((meta.scrollWidth - meta.clientWidth) / 20) + 2);
        for (let step = 0; step < maxPresses; step++) {
          const current = await wrapper.evaluate((el) => {
            const scroller = el.querySelector('.ant-table-content, .ant-table-body');
            const headers = [...el.querySelectorAll('thead th')];
            const lastTh = headers[headers.length - 1] ?? null;
            const sr = scroller.getBoundingClientRect();
            const lr = lastTh ? lastTh.getBoundingClientRect() : null;
            return {
              scrollLeft: scroller.scrollLeft,
              lastHeaderVisible: lr ? lr.right <= sr.right + 1 : false,
            };
          });
          if (current.lastHeaderVisible) break;
          await page.keyboard.press('ArrowRight');
          arrowRightPresses++;
          // Wait on real scroll progress or header visibility (no fixed sleep).
          const progressed = await wrapper.evaluate(
            (el, prevLeft) => new Promise((resolve) => {
              const scroller = el.querySelector('.ant-table-content, .ant-table-body');
              const headers = [...el.querySelectorAll('thead th')];
              const lastTh = headers[headers.length - 1] ?? null;
              const hasAdvanced = () => {
                const sr = scroller.getBoundingClientRect();
                const lr = lastTh ? lastTh.getBoundingClientRect() : null;
                return scroller.scrollLeft > prevLeft || (lr ? lr.right <= sr.right + 1 : false);
              };
              if (hasAdvanced()) {
                resolve(true);
                return;
              }
              let settled = false;
              const finish = (ok) => {
                if (settled) return;
                settled = true;
                scroller.removeEventListener('scroll', onScroll);
                clearTimeout(timer);
                resolve(ok);
              };
              const onScroll = () => {
                if (hasAdvanced()) finish(true);
              };
              scroller.addEventListener('scroll', onScroll, { passive: true });
              const timer = setTimeout(() => finish(hasAdvanced()), 1_000);
            }),
            current.scrollLeft,
          );
          if (!progressed) break;
        }
        // Wait for the final native scroll animation to settle if it is still running.
        await wrapper.evaluate(
          (el) => new Promise((resolve) => {
            const scroller = el.querySelector('.ant-table-content, .ant-table-body');
            const headers = [...el.querySelectorAll('thead th')];
            const lastTh = headers[headers.length - 1] ?? null;
            const isVisible = () => {
              const sr = scroller.getBoundingClientRect();
              const lr = lastTh ? lastTh.getBoundingClientRect() : null;
              return lr ? lr.right <= sr.right + 1 : false;
            };
            if (isVisible()) {
              resolve();
              return;
            }
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              scroller.removeEventListener('scrollend', onDone);
              scroller.removeEventListener('scroll', onScroll);
              clearTimeout(timer);
              resolve();
            };
            const onDone = () => finish();
            const onScroll = () => {
              if (isVisible()) finish();
            };
            scroller.addEventListener('scrollend', onDone, { once: true });
            scroller.addEventListener('scroll', onScroll, { passive: true });
            const timer = setTimeout(finish, 1_000);
          }),
        );
      } else {
        // Fallback check: try Tab into the last focusable item inside the table to see if browser auto-scrolls it.
        const focusables = scrollerLoc.locator('a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])');
        const fCount = await focusables.count();
        if (fCount > 0) {
          await focusables.last().focus();
        }
      }

      const after = await wrapper.evaluate((el) => {
        const scroller = el.querySelector('.ant-table-content, .ant-table-body');
        const headers = [...el.querySelectorAll('thead th')];
        const lastTh = headers[headers.length - 1] ?? null;
        const sr = scroller.getBoundingClientRect();
        const lr = lastTh ? lastTh.getBoundingClientRect() : null;
        return {
          scrollLeftAfter: scroller.scrollLeft,
          lastHeaderVisibleAfter: lr ? lr.right <= sr.right + 1 : false,
        };
      });
      scrollLeftAfter = after.scrollLeftAfter;
      lastHeaderVisibleAfter = after.lastHeaderVisibleAfter;
      scrolledByKeyboard = scrollLeftAfter > meta.scrollLeftBefore;
    }

    reports.push({
      page: targetLabel,
      tableIndex: i,
      ...meta,
      focusAttempt,
      arrowRightPresses,
      scrollLeftAfter,
      scrolledByKeyboard,
      lastHeaderVisibleAfter,
      // Pass if table fits cleanly at 1366, OR if it intentionally scrolls and keyboard reaches the last column.
      lastColumnAccessibleByKeyboard: !meta.needsScroll || lastHeaderVisibleAfter,
    });
  }

  return reports;
}
