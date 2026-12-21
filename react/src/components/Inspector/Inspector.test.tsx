import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Inspector, type InspectorProps } from './Inspector';

/** The component measures the root for stacking and the resize clamp; jsdom
 * reports zero-width rects, so every test pins a desktop width. */
function mockRootWidth(width: number) {
  return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({
    width, height: 300, top: 0, left: 0, right: width, bottom: 300, x: 0, y: 0, toJSON() {},
  }));
}

afterEach(() => { vi.restoreAllMocks(); });

function setup(overrides: Partial<InspectorProps> = {}) {
  const { open = true, ...rest } = overrides;
  const utils = render(
    <Inspector
      open={open}
      bodyAriaLabel="Orders"
      inspectorTitle="Order 42"
      inspectorBodyAriaLabel="Order details"
      inspectorContent={<p>Shipped yesterday</p>}
      {...rest}
    >
      <p>Body content</p>
    </Inspector>,
  );
  const aside = () => document.querySelector('.cj-inspector__aside') as HTMLElement;
  const dock = () => document.querySelector('.cj-inspector__dock') as HTMLElement;
  return { ...utils, aside, dock };
}

describe('Inspector', () => {
  it('splits the panes: body on the left, docked inspector revealed when open', () => {
    const measure = mockRootWidth(1000);
    try {
      const { aside } = setup();
      expect(screen.getByText('Body content')).toBeTruthy();
      expect(screen.getByText('Shipped yesterday')).toBeTruthy();
      expect(screen.getByText('Order 42')).toBeTruthy();
      expect(document.querySelector('.cj-inspector--open')).toBeTruthy();
      expect(document.querySelector('.cj-inspector--stacked')).toBeNull();
      expect(aside().hasAttribute('aria-hidden')).toBe(false);
      expect(aside().hasAttribute('inert')).toBe(false);
      expect((document.querySelector('.cj-inspector') as HTMLElement).style.getPropertyValue('--cj-inspector-width')).toBe('280px');
    } finally { measure.mockRestore(); }
  });

  it('hides the closed dock behind inert + aria-hidden', () => {
    const measure = mockRootWidth(1000);
    try {
      const { aside } = setup({ open: false });
      expect(aside()).toHaveAttribute('aria-hidden', 'true');
      expect(aside()).toHaveAttribute('inert');
      expect(document.querySelector('.cj-inspector--open')).toBeNull();
    } finally { measure.mockRestore(); }
  });

  it('renders the close button only with onClose and calls it', () => {
    const measure = mockRootWidth(1000);
    try {
      const closed = vi.fn();
      const withoutClose = setup();
      expect(withoutClose.queryByRole('button', { name: 'Close' })).toBeNull();
      withoutClose.unmount();
      const { getByRole } = setup({ onClose: closed });
      fireEvent.click(getByRole('button', { name: 'Close' }));
      expect(closed).toHaveBeenCalled();
    } finally { measure.mockRestore(); }
  });

  it('renders the center button only with onInspectorCenter, with the built-in labels', () => {
    const measure = mockRootWidth(1000);
    try {
      const plain = setup();
      expect(plain.queryByRole('button', { name: 'Center selection' })).toBeNull();
      plain.unmount();
      const centered = vi.fn();
      const { getByRole } = setup({ onInspectorCenter: centered });
      fireEvent.click(getByRole('button', { name: 'Center selection' }));
      expect(centered).toHaveBeenCalled();
    } finally { measure.mockRestore(); }
  });

  it('keeps the footer out of the shell until actions are given', () => {
    const measure = mockRootWidth(1000);
    try {
      const bare = setup();
      expect(bare.container.querySelector('[data-inspector-footer]')).toBeNull();
      bare.unmount();
      const withActions = setup({ inspectorActions: <button type="button">Archive</button> });
      expect(withActions.container.querySelector('[data-inspector-footer]')).toBeTruthy();
      expect(withActions.getByRole('button', { name: 'Archive' })).toBeTruthy();
    } finally { measure.mockRestore(); }
  });

  it('surfaces header extras, host header anchors and the body/dock accessible names', () => {
    const measure = mockRootWidth(1000);
    try {
      const { container, aside } = setup({
        inspectorHeaderExtra: <button type="button" aria-label="Pin order" />,
        inspectorHeaderData: { 'data-order-inspector-header': '' },
      });
      expect(screen.getByRole('button', { name: 'Pin order' })).toBeTruthy();
      expect(container.querySelector('[data-order-inspector-header]')).toBeTruthy();
      expect(container.querySelector('.cj-inspector__body')?.getAttribute('aria-label')).toBe('Orders');
      expect(aside().querySelector('[aria-label="Order details"]')).toBeTruthy();
    } finally { measure.mockRestore(); }
  });

  it('applies the padding variant to the dock insets', () => {
    const measure = mockRootWidth(1000);
    try {
      const { dock } = setup({ inspectorPadding: 'md' });
      expect(dock().style.getPropertyValue('--cj-inspector-dock-inset')).toBe('24px');
      expect(dock().style.getPropertyValue('--cj-inspector-dock-inset-sm')).toBe('32px');
    } finally { measure.mockRestore(); }
  });

  it('gates the resize handle on resizable, open and unstacked, then resizes by keyboard', () => {
    const measure = mockRootWidth(1000);
    try {
      const plain = setup({ inspectorResizable: true, open: false });
      expect(plain.queryByRole('separator')).toBeNull();
      plain.unmount();
      const notResizable = setup();
      expect(notResizable.queryByRole('separator')).toBeNull();
      notResizable.unmount();
      const changed = vi.fn();
      const { getByRole } = setup({ inspectorResizable: true, inspectorWidth: 280, onInspectorWidthChange: changed });
      const handle = getByRole('separator');
      expect(handle).toHaveAttribute('aria-valuemin', '180');
      expect(handle).toHaveAttribute('aria-valuemax', '900');
      fireEvent.keyDown(handle, { key: 'ArrowLeft' });
      expect(handle).toHaveAttribute('aria-valuenow', '300');
      expect(changed).toHaveBeenLastCalledWith(300);
      fireEvent.keyDown(handle, { key: 'Home' });
      expect(handle).toHaveAttribute('aria-valuenow', '180');
    } finally { measure.mockRestore(); }
  });

  it('stacks below the threshold, hiding the handle and flooring the dock height', () => {
    const measure = mockRootWidth(400);
    try {
      const { dock } = setup({ inspectorResizable: true });
      expect(document.querySelector('.cj-inspector--stacked')).toBeTruthy();
      expect(screen.queryByRole('separator')).toBeNull();
      expect(dock().style.minHeight).toBe('240px');
    } finally { measure.mockRestore(); }
  });

  it('honours a custom stackBelow breakpoint', () => {
    const measure = mockRootWidth(400);
    try {
      setup({ stackBelow: 200 });
      expect(document.querySelector('.cj-inspector--stacked')).toBeNull();
    } finally { measure.mockRestore(); }
  });

  it('carries the sizing mode classes and intrinsic width option', () => {
    const measure = mockRootWidth(1000);
    try {
      const { container } = setup({ fullHeight: true, fullWidth: false });
      const root = container.querySelector('.cj-inspector') as HTMLElement;
      expect(root.classList.contains('cj-inspector--full-height')).toBe(true);
      expect(root.classList.contains('cj-inspector--intrinsic-width')).toBe(true);
      expect(root.classList.contains('cj-inspector--full-width')).toBe(false);
    } finally { measure.mockRestore(); }
  });
});

describe('Inspector card alignment, css contract', () => {
  // The geometry mirrors network-graph.css, so the alignment rules must mirror
  // it too: the aside's 2px keeps the dock rim out of the overflow:hidden
  // reveal, the main column shares that inset, and the gap keeps the designed
  // 16px between the card edges. jsdom has no layout — the stylesheet is the
  // unit here; probe/df-align.mjs measures the same geometry for real.
  const css = readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'inspector.css'),
    'utf8',
  );
  // Line-anchored: a substring match would let the descendant rules whose
  // selectors *end* in `.cj-inspector__main` pass for the bare one.
  const rule = (selector: string): string =>
    css.match(new RegExp(`^${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[^}]*\\}`, 'm'))?.[0] ?? '';

  it('insets the body column to the dock line while open', () => {
    expect(rule('.cj-inspector--open > .cj-inspector__main')).toMatch(/padding:\s*2px/);
  });

  it('keeps the designed 16px between the two card edges', () => {
    expect(rule('.cj-inspector.cj-inspector--open')).toMatch(/gap:\s*12px/);
  });

  it('leaves the closed body flush with the host box', () => {
    expect(rule('.cj-inspector__main')).not.toMatch(/padding:\s*\d/);
    expect(css.match(/>\s*\.cj-inspector__main\s*\{[^}]*padding:\s*\d/g)?.length ?? 0).toBe(1);
  });

  it('keeps the ring clearance the inset was made for', () => {
    expect(rule('.cj-inspector__aside-inner')).toMatch(/padding:\s*2px/);
  });

  it('slides the inset with the dock and honours reduced motion', () => {
    expect(rule('.cj-inspector__main')).toMatch(/transition:\s*padding\s+240ms\s+ease/);
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce)'));
    expect(reduced).toMatch(/\.cj-inspector__main[^}]*\{[^}]*transition:\s*none/);
  });
});
