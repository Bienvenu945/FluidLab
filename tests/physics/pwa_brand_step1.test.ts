import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../..');

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  // PNG signature + IHDR chunk (width at offset 16, height at offset 20)
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('Étape 1 — Identité visuelle officielle & icônes PWA', () => {
  it('fournit toutes les icônes PWA, Apple Touch et favicon aux dimensions exactes', () => {
    const expectedSizes: Array<[string, number, number]> = [
      ['public/pwa-brand-192x192.png', 192, 192],
      ['public/pwa-brand-512x512.png', 512, 512],
      ['public/pwa-brand-maskable-512x512.png', 512, 512],
      ['public/apple-touch-icon.png', 180, 180],
      ['public/favicon-64.png', 64, 64],
    ];

    for (const [relPath, w, h] of expectedSizes) {
      const fullPath = path.join(ROOT, relPath);
      expect(fs.existsSync(fullPath)).toBe(true);
      const dims = readPngDimensions(fullPath);
      expect(dims).toEqual({ width: w, height: h });
    }
  });

  it('supprime les anciennes icônes PWA et remplace icon.svg par le symbole officiel #1045ad', () => {
    const legacyPaths = [
      'public/pwa-192x192.png',
      'public/pwa-512x512.png',
      'public/pwa-maskable-512x512.png',
    ];
    for (const relPath of legacyPaths) {
      expect(fs.existsSync(path.join(ROOT, relPath))).toBe(false);
    }

    const iconSvg = fs.readFileSync(path.join(ROOT, 'public/icon.svg'), 'utf8');
    expect(iconSvg).toContain('#1045ad');
    expect(iconSvg).not.toContain('#0f172a');
    expect(iconSvg).not.toContain('#38bdf8');
  });

  it('configure vite.config.ts et index.html avec les nouveaux chemins d’icônes et nettoyage du cache SW', () => {
    const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain('pwa-brand-192x192.png');
    expect(viteConfig).toContain('pwa-brand-512x512.png');
    expect(viteConfig).toContain('pwa-brand-maskable-512x512.png');
    expect(viteConfig).toContain('assets/brand/symbol.svg');
    expect(viteConfig).toContain('cleanupOutdatedCaches: true');
    expect(viteConfig).toContain('clientsClaim: true');
    expect(viteConfig).toContain('skipWaiting: true');
    expect(viteConfig).toContain("lang: 'fr'");
    expect(viteConfig).toContain("basePath.startsWith('/')");
    expect(viteConfig).not.toContain('pwa-192x192.png');
    expect(viteConfig).not.toContain('pwa-512x512.png');

    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(indexHtml).toContain('/assets/brand/symbol.svg');
    expect(indexHtml).toContain('/favicon-64.png');
    expect(indexHtml).toContain('/apple-touch-icon.png');
    expect(indexHtml).toContain('#1045ad');
  });
});
