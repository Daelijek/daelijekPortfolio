import { describe, expect, it } from 'vitest';
import { findCurrentNavItem } from '@/components/navigation/navItems';

const items = ['/', '/about', '/projects', '/contact'].map((href, i) => ({ href, index: String(i + 1), label: href }));

describe('current section in the nav capsule', () => {
  it.each([
    ['/', '/'],
    ['/about', '/about'],
    ['/projects', '/projects'],
    ['/projects/finance-management-app', '/projects'],
    ['/projectsx', '/'],
  ])('%s belongs to %s', (path, expected) => {
    expect(findCurrentNavItem(items, path).href).toBe(expected);
  });
});
