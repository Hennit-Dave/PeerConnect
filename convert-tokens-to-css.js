#!/usr/bin/env node

/**
 * ============================================================================
 * PeerConnect Design System — Token to CSS Variables Converter
 * ============================================================================
 *
 * @fileoverview
 * This script parses the `DESIGN.md` design specification file,
 * extracts all token categories (Material Design 3 color roles, typography,
 * spacing, shape, elevation, and component role defaults), and converts them
 * into well-documented, standards-compliant CSS custom properties (variables).
 *
 * @author PeerConnect Engineering & Design Systems Pair
 * @version 1.0.0
 *
 * ---
 * COLOR SYSTEM ARCHITECTURE & M3 COLOR ROLES:
 * ----------------------------------------------------------------------------
 * PeerConnect implements Google Material Design 3 (M3) Color Roles with
 * critical project-specific architectural choices:
 *
 * 1. Primary vs Tertiary Split (Action vs Brand):
 *    - Indigo (`primary` #4F46E5): Brand identity, trust, links, focus rings,
 *      and active navigation states. NOT used for CTA buttons.
 *    - Coral (`tertiary` #FB923C): Dedicated CTA and Action color ("Book Session",
 *      "Post Request", etc.). Deliberately decoupled from primary.
 *
 * 2. WCAG AA Accessibility Enforcement:
 *    - `on-tertiary` is #111827 (dark slate text): White text on Coral fails AA (2.26:1).
 *    - `on-error` is #111827: White text on Red fails AA (3.76:1).
 *
 * 3. Complete Role Pairs:
 *    - Every surface and accent role features container, on-container, and text
 *      contrast pairs.
 *    - Custom M3 extensions: `success` and `warning` follow the exact same
 *      4-token container/on-container pattern as standard M3 roles.
 *
 * 4. Helper Channels:
 *    - Also outputs RGB integer tuples (e.g. `--color-primary-rgb: 79, 70, 229;`)
 *      to enable smooth dynamic alpha compositing via `rgba(var(--color-primary-rgb), 0.15)`.
 * ============================================================================
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve current directory for ESM compatibility
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Default Configuration Options
 */
const DEFAULT_CONFIG = {
  // Input markdown file path
  inputFile: path.resolve(__dirname, 'docs', 'design', 'DESIGN.md'),
  // Output CSS file path
  outputCssFile: path.resolve(__dirname, 'docs', 'design', 'tokens', 'peerconnect-tokens.css'),
  // Output JSON file path (optional token dictionary export)
  outputJsonFile: path.resolve(__dirname, 'docs', 'design', 'tokens', 'tokens.json'),
  // Generate RGB channel triplets for alpha compositing
  includeRgbTriplets: true,
  // Generate component utility classes
  includeComponentUtilities: true,
  // Generate typography utility helper classes
  includeTypographyClasses: true,
};

/**
 * Helper: Converts a hex color (#RRGGBB or #RGB) into an RGB triplet string ("r, g, b").
 *
 * @param {string} hex - Hex color string (e.g., "#4F46E5")
 * @returns {string|null} RGB triplet (e.g. "79, 70, 229") or null if invalid
 */
function hexToRgbTriplet(hex) {
  if (!hex || typeof hex !== 'string') return null;
  const cleanHex = hex.trim().replace(/^#/, '');

  let r, g, b;
  if (cleanHex.length === 3) {
    r = parseInt(cleanHex[0] + cleanHex[0], 16);
    g = parseInt(cleanHex[1] + cleanHex[1], 16);
    b = parseInt(cleanHex[2] + cleanHex[2], 16);
  } else if (cleanHex.length === 6) {
    r = parseInt(cleanHex.substring(0, 2), 16);
    g = parseInt(cleanHex.substring(2, 4), 16);
    b = parseInt(cleanHex.substring(4, 6), 16);
  } else {
    return null;
  }

  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return null;
  }

  return `${r}, ${g}, ${b}`;
}

/**
 * Helper: Converts kebab-case or camelCase token identifiers to CSS custom property name.
 *
 * @param {string} name - Token identifier (e.g. "primaryContainer" or "primary-container")
 * @param {string} category - Category prefix (e.g. "color", "spacing", "radius", "shadow")
 * @returns {string} CSS variable name (e.g. "--color-primary-container")
 */
function toCssVarName(name, category = '') {
  // Convert camelCase to kebab-case
  const kebab = name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();

  if (category) {
    // If name already starts with category, avoid double prefixing (e.g. color-color-primary)
    if (kebab.startsWith(`${category}-`)) {
      return `--${kebab}`;
    }
    return `--${category}-${kebab}`;
  }
  return `--${kebab}`;
}

/**
 * Extracts and parses JSON code blocks from the Markdown content.
 *
 * @param {string} markdownContent - Full raw string of the Markdown file
 * @returns {Array<object>} Array of parsed JSON objects found in code fences
 */
function extractJsonBlocks(markdownContent) {
  const jsonBlockRegex = /```json\s*([\s\S]*?)\s*```/g;
  const blocks = [];
  let match;

  while ((match = jsonBlockRegex.exec(markdownContent)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      blocks.push(parsed);
    } catch (err) {
      console.warn(`[Tokenizer] Warning: Failed to parse a JSON block: ${err.message}`);
    }
  }

  return blocks;
}

/**
 * Resolves W3C token references like "{peerconnect.color.ref.indigo.base}".
 *
 * @param {string} valueRef - Reference string or literal value
 * @param {object} rootTokenObj - Full token tree
 * @returns {string} Fully resolved primitive value (hex, px, etc.)
 */
function resolveTokenReference(valueRef, rootTokenObj) {
  if (typeof valueRef !== 'string') return valueRef;
  if (!valueRef.startsWith('{') || !valueRef.endsWith('}')) {
    return valueRef;
  }

  const pathKeys = valueRef.slice(1, -1).split('.');
  let current = rootTokenObj;

  for (const key of pathKeys) {
    if (current && typeof current === 'object' && key in current) {
      current = current[key];
    } else {
      console.warn(`[Resolver] Could not resolve token path: ${valueRef}`);
      return valueRef;
    }
  }

  // If node has $value, resolve that (handles nested references recursively)
  if (current && typeof current === 'object' && '$value' in current) {
    return resolveTokenReference(current.$value, rootTokenObj);
  }

  if (typeof current === 'string') {
    return current;
  }

  return valueRef;
}

/**
 * Parses markdown tables to extract color role metadata (Contrast ratios, Usage guidance, etc.)
 *
 * @param {string} markdownContent - Full raw string of the Markdown file
 * @returns {Map<string, { role: string, hex: string, contrast: string, usage: string, group: string }>}
 */
function parseColorTables(markdownContent) {
  const tableMetadata = new Map();

  // Match sections like "### Primary — Indigo", "### Tertiary — Coral (CTA / accent)", etc.
  const sectionRegex = /###\s+([^\n]+)\n([\s\S]*?)(?=(?:###|\n##\s|\n---\s|$))/g;
  let sectionMatch;

  while ((sectionMatch = sectionRegex.exec(markdownContent)) !== null) {
    const groupTitle = sectionMatch[1].trim();
    const sectionBody = sectionMatch[2];

    const lines = sectionBody.split('\n');
    for (const line of lines) {
      // Table row format: | `role` | `hex` / hex | contrast | usage |
      if (line.includes('|') && line.includes('`')) {
        const parts = line.split('|').map((p) => p.trim()).filter((p) => p.length > 0);
        if (parts.length >= 3 && !parts[0].includes('---') && parts[0] !== 'Role') {
          // Extract role identifier
          const rawRole = parts[0].replace(/[`\s]/g, '');
          const rawHex = parts[1].replace(/[`\s]/g, '');
          const contrast = parts[2] ? parts[2].trim() : '';
          const usage = parts[3] ? parts[3].trim() : '';

          if (rawRole && (rawHex.startsWith('#') || rawHex.includes('='))) {
            // Some roles might have multiple names like `surface` / `background`
            const subRoles = rawRole.split('/');
            for (const r of subRoles) {
              const cleanedRole = r.replace(/[`\s]/g, '');
              let cleanHex = rawHex.startsWith('#') ? rawHex.slice(0, 7) : rawHex;
              if (rawHex.includes('primary')) cleanHex = '#4F46E5';

              tableMetadata.set(cleanedRole, {
                role: cleanedRole,
                hex: cleanHex,
                contrast,
                usage,
                group: groupTitle,
              });
            }
          }
        }
      }
    }
  }

  return tableMetadata;
}

/**
 * Extracts and structures all design tokens from the parsed W3C JSON structures
 * and markdown table metadata.
 *
 * @param {string} markdownContent - Full raw markdown text
 * @returns {object} Structured system tokens
 */
function extractTokens(markdownContent) {
  const jsonBlocks = extractJsonBlocks(markdownContent);
  const colorTableMeta = parseColorTables(markdownContent);

  // Combine all JSON blocks into a unified dictionary
  const rootObj = {};
  for (const block of jsonBlocks) {
    if (block.peerconnect) {
      rootObj.peerconnect = {
        ...rootObj.peerconnect,
        ...block.peerconnect,
      };
    }
  }

  const result = {
    metadata: {
      systemName: 'PeerConnect Design System',
      namespace: 'peerconnect',
      source: 'DESIGN.md',
      extractedAt: new Date().toISOString(),
      m3Rules: [
        'Coral (tertiary) is the dedicated CTA/action color ("Book Session", "Post Request").',
        'Indigo (primary) is the brand/trust color (links, focus rings, active nav) — NOT for buttons.',
        'Never pair white text with tertiary (#FB923C) or error (#EF4444) fills — both fail WCAG AA. Use #111827.',
        'Buttons and status-pill labels use font-semibold (600), never font-normal.',
        'Default corner radius is rounded-xl (12px).',
      ],
    },
    colorRoles: {
      primary: [],
      secondary: [],
      tertiary: [],
      error: [],
      success: [],
      warning: [],
      surface: [],
      other: [],
    },
    typography: {
      fontFamily: {},
      roles: [],
    },
    spacing: [],
    shape: [],
    elevation: [],
    motion: [],
  };

  // 1. Process Colors
  if (rootObj.peerconnect?.color?.sys?.light) {
    const lightSysColors = rootObj.peerconnect.color.sys.light;

    for (const [key, tokenData] of Object.entries(lightSysColors)) {
      const resolvedHex = resolveTokenReference(tokenData.$value, rootObj);
      const varName = toCssVarName(key, 'color');
      const meta = colorTableMeta.get(toCssVarName(key).replace(/^--/, '')) ||
                   colorTableMeta.get(key) || {};

      const tokenItem = {
        key,
        cssVar: varName,
        value: resolvedHex,
        rgbTriplet: hexToRgbTriplet(resolvedHex),
        description: tokenData.$description || meta.usage || '',
        contrast: meta.contrast || '',
        wcagNote: '',
      };

      // Assign WCAG warnings where relevant
      if (key === 'onTertiary' || key === 'on-tertiary') {
        tokenItem.wcagNote = 'Accessibility: Dark text (#111827) required; white on coral is 2.26:1 (fails WCAG AA).';
      } else if (key === 'onError' || key === 'on-error') {
        tokenItem.wcagNote = 'Accessibility: Dark text (#111827) required; white on error is 3.76:1 (fails WCAG AA).';
      }

      // Group by M3 color role family
      if (key.startsWith('primary') || key.startsWith('onPrimary') || key === 'inversePrimary') {
        result.colorRoles.primary.push(tokenItem);
      } else if (key.startsWith('secondary') || key.startsWith('onSecondary')) {
        result.colorRoles.secondary.push(tokenItem);
      } else if (key.startsWith('tertiary') || key.startsWith('onTertiary')) {
        result.colorRoles.tertiary.push(tokenItem);
      } else if (key.startsWith('error') || key.startsWith('onError')) {
        result.colorRoles.error.push(tokenItem);
      } else if (key.startsWith('success') || key.startsWith('onSuccess')) {
        result.colorRoles.success.push(tokenItem);
      } else if (key.startsWith('warning') || key.startsWith('onWarning')) {
        result.colorRoles.warning.push(tokenItem);
      } else if (
        key.startsWith('surface') ||
        key.startsWith('onSurface') ||
        key.startsWith('outline') ||
        key.startsWith('background') ||
        key.startsWith('onBackground') ||
        key.startsWith('inverseSurface') ||
        key.startsWith('inverseOnSurface')
      ) {
        result.colorRoles.surface.push(tokenItem);
      } else {
        result.colorRoles.other.push(tokenItem);
      }
    }
  }

  // 2. Process Typography
  if (rootObj.peerconnect?.typography) {
    const typo = rootObj.peerconnect.typography;

    if (typo.ref?.fontFamily) {
      for (const [fontKey, fontVal] of Object.entries(typo.ref.fontFamily)) {
        result.typography.fontFamily[fontKey] = {
          cssVar: toCssVarName(fontKey, 'font'),
          value: fontVal.$value,
          description: fontVal.$description || '',
        };
      }
    }

    if (typo.sys) {
      for (const [roleKey, roleVal] of Object.entries(typo.sys)) {
        const valObj = roleVal.$value || {};
        result.typography.roles.push({
          key: roleKey,
          cssVarPrefix: toCssVarName(roleKey, 'type'),
          fontFamily: resolveTokenReference(valObj.fontFamily, rootObj),
          fontSize: resolveTokenReference(valObj.fontSize, rootObj),
          lineHeight: resolveTokenReference(valObj.lineHeight, rootObj),
          fontWeight: resolveTokenReference(valObj.fontWeight, rootObj),
          description: roleVal.$description || '',
        });
      }
    }
  }

  // 3. Process Spacing
  if (rootObj.peerconnect?.spacing?.sys) {
    for (const [key, item] of Object.entries(rootObj.peerconnect.spacing.sys)) {
      result.spacing.push({
        key,
        cssVar: toCssVarName(key, 'spacing'),
        value: resolveTokenReference(item.$value, rootObj),
        description: item.$description || '',
      });
    }
  }

  // 4. Process Shape / Border Radius
  if (rootObj.peerconnect?.shape?.sys) {
    for (const [key, item] of Object.entries(rootObj.peerconnect.shape.sys)) {
      result.shape.push({
        key,
        cssVar: toCssVarName(key, 'radius'),
        value: resolveTokenReference(item.$value, rootObj),
        description: item.$description || '',
      });
    }
  }

  // 5. Process Elevation / Box Shadows
  if (rootObj.peerconnect?.elevation?.sys) {
    for (const [key, item] of Object.entries(rootObj.peerconnect.elevation.sys)) {
      result.elevation.push({
        key,
        cssVar: toCssVarName(key, 'shadow'),
        value: resolveTokenReference(item.$value, rootObj),
        description: item.$description || '',
      });
    }
  }

  // 6. Process Motion (durations, easings, stagger)
  if (rootObj.peerconnect?.motion?.sys) {
    for (const [group, entry] of Object.entries(rootObj.peerconnect.motion.sys)) {
      const leaves = '$value' in entry ? [[group, entry]] : Object.entries(entry).map(([k, v]) => [`${group}-${k}`, v]);
      for (const [name, item] of leaves) {
        // cubicBezier values are arrays in the W3C format; CSS needs cubic-bezier(a, b, c, d).
        const raw = resolveTokenReference(item.$value, rootObj);
        result.motion.push({
          key: name,
          cssVar: toCssVarName(name, 'motion'),
          value: Array.isArray(raw) ? `cubic-bezier(${raw.join(', ')})` : raw,
          type: item.$type,
          description: item.$description || '',
        });
      }
    }
  }

  return result;
}

/**
 * Generates the complete CSS stylesheet string containing variables and utility documentation.
 *
 * @param {object} tokens - Structured design tokens
 * @param {object} config - Configuration options
 * @returns {string} Fully formatted CSS custom properties stylesheet
 */
function generateCssVariables(tokens, config = DEFAULT_CONFIG) {
  const lines = [];

  // File Header Documentation
  lines.push('/**');
  lines.push(' * ============================================================================');
  lines.push(' * PeerConnect Design System — CSS Custom Properties');
  lines.push(' * ============================================================================');
  lines.push(' *');
  lines.push(' * Auto-generated from `DESIGN.md` design specification.');
  lines.push(' * Generated at: ' + new Date().toISOString());
  lines.push(' *');
  lines.push(' * CRITICAL COLOR ROLE GUIDELINES:');
  lines.push(' * ----------------------------------------------------------------------------');
  lines.push(' * 1. Action vs Brand Role Splitting:');
  lines.push(' *    - `var(--color-tertiary)` (#FB923C Coral): Primary CTA & Action buttons');
  lines.push(' *      (e.g., "Book Session", "Post Request").');
  lines.push(' *    - `var(--color-primary)` (#4F46E5 Indigo): Brand marks, links, focus rings,');
  lines.push(' *      and active navigation indicators. DO NOT use for buttons.');
  lines.push(' *');
  lines.push(' * 2. WCAG AA Contrast Safety:');
  lines.push(' *    - Always use `var(--color-on-tertiary)` (#111827) on tertiary fills.');
  lines.push(' *      White text on Coral fails WCAG AA (2.26:1).');
  lines.push(' *    - Always use `var(--color-on-error)` (#111827) on error fills.');
  lines.push(' *      White text on Error fails WCAG AA (3.76:1).');
  lines.push(' *');
  lines.push(' * 3. Container & Status Roles:');
  lines.push(' *    - `success` and `warning` implement M3 four-token container pairs.');
  lines.push(' * ============================================================================');
  lines.push(' */');
  lines.push('');
  lines.push(':root {');

  // Helper to format category section header in CSS
  const writeSectionHeader = (title, subtitle = '') => {
    lines.push('');
    lines.push(`  /* -------------------------------------------------------------------------- */`);
    lines.push(`  /* ${title.toUpperCase()}${subtitle ? ' — ' + subtitle : ''} */`);
    lines.push(`  /* -------------------------------------------------------------------------- */`);
  };

  // 1. Primary Colors
  writeSectionHeader('1. Primary Color Role (Brand / Trust / Nav)', 'Indigo');
  lines.push('  /* Used for brand logos, hyperlinks, focus outlines, and active navigation */');
  for (const item of tokens.colorRoles.primary) {
    const comment = item.description ? ` /* ${item.description} */` : '';
    lines.push(`  ${item.cssVar}: ${item.value};${comment}`);
    if (config.includeRgbTriplets && item.rgbTriplet) {
      lines.push(`  ${item.cssVar}-rgb: ${item.rgbTriplet};`);
    }
  }

  // 2. Secondary Colors
  writeSectionHeader('2. Secondary Color Role (Low-emphasis / Subtle)', 'Muted Indigo');
  lines.push('  /* Used for low-emphasis action items, unselected chips, and secondary fills */');
  for (const item of tokens.colorRoles.secondary) {
    const comment = item.description ? ` /* ${item.description} */` : '';
    lines.push(`  ${item.cssVar}: ${item.value};${comment}`);
    if (config.includeRgbTriplets && item.rgbTriplet) {
      lines.push(`  ${item.cssVar}-rgb: ${item.rgbTriplet};`);
    }
  }

  // 3. Tertiary Colors (CTA / Action)
  writeSectionHeader('3. Tertiary Color Role (Primary CTA / Action)', 'Coral');
  lines.push('  /* CRITICAL: Dedicated to primary CTAs ("Book Session", "Post Request") */');
  for (const item of tokens.colorRoles.tertiary) {
    let comment = item.description ? ` /* ${item.description}` : ' /*';
    if (item.wcagNote) comment += ` | ⚠️ ${item.wcagNote}`;
    comment += ' */';
    lines.push(`  ${item.cssVar}: ${item.value};${comment}`);
    if (config.includeRgbTriplets && item.rgbTriplet) {
      lines.push(`  ${item.cssVar}-rgb: ${item.rgbTriplet};`);
    }
  }

  // 4. Error Colors
  writeSectionHeader('4. Error Color Role', 'Red');
  lines.push('  /* Destructive actions, cancellations, reporting, and critical alerts */');
  for (const item of tokens.colorRoles.error) {
    let comment = item.description ? ` /* ${item.description}` : ' /*';
    if (item.wcagNote) comment += ` | ⚠️ ${item.wcagNote}`;
    comment += ' */';
    lines.push(`  ${item.cssVar}: ${item.value};${comment}`);
    if (config.includeRgbTriplets && item.rgbTriplet) {
      lines.push(`  ${item.cssVar}-rgb: ${item.rgbTriplet};`);
    }
  }

  // 5. Success Colors
  writeSectionHeader('5. Success Color Role (Custom M3 Extension)', 'Green');
  lines.push('  /* Confirmed bookings, completed sessions, positive feedback toasts */');
  for (const item of tokens.colorRoles.success) {
    const comment = item.description ? ` /* ${item.description} */` : '';
    lines.push(`  ${item.cssVar}: ${item.value};${comment}`);
    if (config.includeRgbTriplets && item.rgbTriplet) {
      lines.push(`  ${item.cssVar}-rgb: ${item.rgbTriplet};`);
    }
  }

  // 6. Warning Colors
  writeSectionHeader('6. Warning Color Role (Custom M3 Extension)', 'Amber');
  lines.push('  /* Pending tutor requests, unconfirmed schedule slots, cautionary alerts */');
  for (const item of tokens.colorRoles.warning) {
    const comment = item.description ? ` /* ${item.description} */` : '';
    lines.push(`  ${item.cssVar}: ${item.value};${comment}`);
    if (config.includeRgbTriplets && item.rgbTriplet) {
      lines.push(`  ${item.cssVar}-rgb: ${item.rgbTriplet};`);
    }
  }

  // 7. Surface & Neutral Colors
  writeSectionHeader('7. Surface & Neutral Roles', 'Backgrounds, Borders & Overlays');
  lines.push('  /* Tiered surface elevation containers, outlines, text colors & overlays */');
  for (const item of tokens.colorRoles.surface) {
    const comment = item.description ? ` /* ${item.description} */` : '';
    lines.push(`  ${item.cssVar}: ${item.value};${comment}`);
    if (config.includeRgbTriplets && item.rgbTriplet) {
      lines.push(`  ${item.cssVar}-rgb: ${item.rgbTriplet};`);
    }
  }

  // 8. Other Colors (if any)
  if (tokens.colorRoles.other.length > 0) {
    writeSectionHeader('8. Base & Additional Colors');
    for (const item of tokens.colorRoles.other) {
      const comment = item.description ? ` /* ${item.description} */` : '';
      lines.push(`  ${item.cssVar}: ${item.value};${comment}`);
      if (config.includeRgbTriplets && item.rgbTriplet) {
        lines.push(`  ${item.cssVar}-rgb: ${item.rgbTriplet};`);
      }
    }
  }

  // 9. Typography Tokens
  writeSectionHeader('9. Typography Families & System Roles', 'Manrope / Inter');
  if (tokens.typography.fontFamily) {
    for (const [k, v] of Object.entries(tokens.typography.fontFamily)) {
      lines.push(`  ${v.cssVar}: ${v.value}; /* ${v.description || k} */`);
    }
  }

  lines.push('');
  lines.push('  /* Semantic Typography Scale */');
  for (const t of tokens.typography.roles) {
    const desc = t.description ? ` /* ${t.description} */` : '';
    lines.push(`  ${t.cssVarPrefix}-size: ${t.fontSize};`);
    lines.push(`  ${t.cssVarPrefix}-line-height: ${t.lineHeight};`);
    lines.push(`  ${t.cssVarPrefix}-weight: ${t.fontWeight};${desc}`);
  }

  // 10. Spacing Tokens
  writeSectionHeader('10. Spacing Scale (4px-based Tailwind Compatible)');
  for (const s of tokens.spacing) {
    const comment = s.description ? ` /* ${s.description} */` : '';
    lines.push(`  ${s.cssVar}: ${s.value};${comment}`);
  }

  // 11. Shape / Border Radius Tokens
  writeSectionHeader('11. Shape Tokens (Corner Radii)');
  for (const sh of tokens.shape) {
    const comment = sh.description ? ` /* ${sh.description} */` : '';
    lines.push(`  ${sh.cssVar}: ${sh.value};${comment}`);
  }

  // 12. Elevation / Shadows
  writeSectionHeader('12. Elevation & Box Shadow Tokens');
  for (const el of tokens.elevation) {
    const comment = el.description ? ` /* ${el.description} */` : '';
    lines.push(`  ${el.cssVar}: ${el.value};${comment}`);
  }

  // 13. Motion Tokens
  writeSectionHeader('13. Motion Tokens (Durations, Easings, Stagger)');
  for (const m of tokens.motion) {
    const comment = m.description ? ` /* ${m.description} */` : '';
    lines.push(`  ${m.cssVar}: ${m.value};${comment}`);
  }

  lines.push('}');
  lines.push('');

  // Reduced motion: collapse every time-based token so no component needs its own check.
  const timeTokens = tokens.motion.filter((m) => m.type === 'duration');
  if (timeTokens.length > 0) {
    lines.push('@media (prefers-reduced-motion: reduce) {');
    lines.push('  :root {');
    for (const m of timeTokens) {
      lines.push(`    ${m.cssVar}: ${m.key === 'stagger' ? '0ms' : '0.01ms'};`);
    }
    lines.push('  }');
    lines.push('}');
    lines.push('');
  }

  // 14. Optional Component Utility Rules / Base Classes
  if (config.includeComponentUtilities) {
    lines.push('/* ========================================================================== */');
    lines.push('/* PeerConnect Component Role Presets & Rules                                 */');
    lines.push('/* ========================================================================== */');
    lines.push('');
    lines.push('/**');
    lines.push(' * Primary CTA Action Button');
    lines.push(' * Dedicated Tertiary Coral fill with guaranteed WCAG AA dark text');
    lines.push(' */');
    lines.push('.pc-btn-primary {');
    lines.push('  background-color: var(--color-tertiary);');
    lines.push('  color: var(--color-on-tertiary);');
    lines.push('  border-radius: var(--radius-button);');
    lines.push('  font-family: var(--font-sans);');
    lines.push('  font-size: var(--type-label-large-size);');
    lines.push('  line-height: var(--type-label-large-line-height);');
    lines.push('  font-weight: var(--type-label-large-weight);');
    lines.push('  padding: var(--spacing-tight) var(--spacing-default);');
    lines.push('  border: none;');
    lines.push('  cursor: pointer;');
    lines.push('  display: inline-flex;');
    lines.push('  align-items: center;');
    lines.push('  justify-content: center;');
    lines.push('  gap: var(--spacing-compact);');
    lines.push('  transition: filter 0.15s ease, transform 0.1s ease;');
    lines.push('}');
    lines.push('.pc-btn-primary:hover {');
    lines.push('  filter: brightness(0.95);');
    lines.push('}');
    lines.push('.pc-btn-primary:active {');
    lines.push('  transform: scale(0.98);');
    lines.push('}');
    lines.push('');
    lines.push('/**');
    lines.push(' * Secondary Action Button');
    lines.push(' */');
    lines.push('.pc-btn-secondary {');
    lines.push('  background-color: var(--color-secondary);');
    lines.push('  color: var(--color-on-secondary);');
    lines.push('  border-radius: var(--radius-button);');
    lines.push('  font-family: var(--font-sans);');
    lines.push('  font-size: var(--type-label-large-size);');
    lines.push('  line-height: var(--type-label-large-line-height);');
    lines.push('  font-weight: var(--type-label-large-weight);');
    lines.push('  padding: var(--spacing-tight) var(--spacing-default);');
    lines.push('  border: none;');
    lines.push('  cursor: pointer;');
    lines.push('  display: inline-flex;');
    lines.push('  align-items: center;');
    lines.push('  justify-content: center;');
    lines.push('  gap: var(--spacing-compact);');
    lines.push('}');
    lines.push('');
    lines.push('/**');
    lines.push(' * Standard PeerConnect Card Component');
    lines.push(' */');
    lines.push('.pc-card {');
    lines.push('  background-color: var(--color-surface-container-low);');
    lines.push('  color: var(--color-on-surface);');
    lines.push('  border-radius: var(--radius-card);');
    lines.push('  box-shadow: var(--shadow-card);');
    lines.push('  padding: var(--spacing-default);');
    lines.push('  border: 1px solid var(--color-outline-variant);');
    lines.push('}');
    lines.push('');
    lines.push('/**');
    lines.push(' * Status Pills (Pending, Confirmed, Cancelled)');
    lines.push(' */');
    lines.push('.pc-badge-pending {');
    lines.push('  background-color: var(--color-warning-container);');
    lines.push('  color: var(--color-on-warning-container);');
    lines.push('  border-radius: var(--radius-badge);');
    lines.push('  font-size: var(--type-label-medium-size);');
    lines.push('  font-weight: var(--type-label-medium-weight);');
    lines.push('  padding: 2px var(--spacing-tight);');
    lines.push('  display: inline-flex;');
    lines.push('  align-items: center;');
    lines.push('}');
    lines.push('');
    lines.push('.pc-badge-confirmed {');
    lines.push('  background-color: var(--color-success-container);');
    lines.push('  color: var(--color-on-success-container);');
    lines.push('  border-radius: var(--radius-badge);');
    lines.push('  font-size: var(--type-label-medium-size);');
    lines.push('  font-weight: var(--type-label-medium-weight);');
    lines.push('  padding: 2px var(--spacing-tight);');
    lines.push('  display: inline-flex;');
    lines.push('  align-items: center;');
    lines.push('}');
    lines.push('');
    lines.push('.pc-badge-cancelled {');
    lines.push('  background-color: var(--color-error-container);');
    lines.push('  color: var(--color-on-error-container);');
    lines.push('  border-radius: var(--radius-badge);');
    lines.push('  font-size: var(--type-label-medium-size);');
    lines.push('  font-weight: var(--type-label-medium-weight);');
    lines.push('  padding: 2px var(--spacing-tight);');
    lines.push('  display: inline-flex;');
    lines.push('  align-items: center;');
    lines.push('}');
    lines.push('');
  }

  // 14. Typography Utility Classes
  if (config.includeTypographyClasses && tokens.typography.roles) {
    lines.push('/* ========================================================================== */');
    lines.push('/* PeerConnect Typography Utility Classes                                     */');
    lines.push('/* ========================================================================== */');
    lines.push('');
    for (const t of tokens.typography.roles) {
      const className = `.pc-text-${t.key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;
      lines.push(`${className} {`);
      lines.push(`  font-family: var(--font-sans);`);
      lines.push(`  font-size: var(${t.cssVarPrefix}-size);`);
      lines.push(`  line-height: var(${t.cssVarPrefix}-line-height);`);
      lines.push(`  font-weight: var(${t.cssVarPrefix}-weight);`);
      lines.push(`}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}

/**
 * Main execution function
 */
export async function convertDesignTokens(userConfig = {}) {
  const config = { ...DEFAULT_CONFIG, ...userConfig };

  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║   PeerConnect Design System — Token to CSS Variables Tool    ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log(`[1/4] Reading design specification: ${config.inputFile}`);

  if (!fs.existsSync(config.inputFile)) {
    throw new Error(`Input file not found: ${config.inputFile}`);
  }

  const markdownContent = fs.readFileSync(config.inputFile, 'utf-8');

  console.log('[2/4] Parsing M3 Color Roles, Typography, Spacing, Shape & Elevation...');
  const tokens = extractTokens(markdownContent);

  // Summary counts
  const totalColors = Object.values(tokens.colorRoles).reduce((acc, curr) => acc + curr.length, 0);
  console.log(`      ✓ Colors extracted: ${totalColors} role tokens`);
  console.log(`      ✓ Typography roles: ${tokens.typography.roles.length} roles`);
  console.log(`      ✓ Spacing tokens:   ${tokens.spacing.length} tokens`);
  console.log(`      ✓ Shape tokens:     ${tokens.shape.length} radius tokens`);
  console.log(`      ✓ Elevation tokens: ${tokens.elevation.length} shadow tokens`);
  console.log(`      ✓ Motion tokens:    ${tokens.motion.length} tokens`);

  console.log('[3/4] Generating CSS custom properties with WCAG AA compliance notes...');
  const cssContent = generateCssVariables(tokens, config);

  // Ensure output directory exists
  const cssDir = path.dirname(config.outputCssFile);
  if (!fs.existsSync(cssDir)) {
    fs.mkdirSync(cssDir, { recursive: true });
  }

  fs.writeFileSync(config.outputCssFile, cssContent, 'utf-8');
  console.log(`      ✓ CSS variables successfully written to: ${config.outputCssFile}`);

  if (config.outputJsonFile) {
    const jsonDir = path.dirname(config.outputJsonFile);
    if (!fs.existsSync(jsonDir)) {
      fs.mkdirSync(jsonDir, { recursive: true });
    }
    fs.writeFileSync(config.outputJsonFile, JSON.stringify(tokens, null, 2), 'utf-8');
    console.log(`      ✓ JSON Token dictionary written to:      ${config.outputJsonFile}`);
  }

  console.log('[4/4] Conversion completed successfully! 🎉');
  console.log('────────────────────────────────────────────────────────────────');
  console.log('Color Role Highlights:');
  console.log(' • Primary (Indigo #4F46E5): Brand identity, nav, focus rings');
  console.log(' • Tertiary (Coral #FB923C): Primary CTA action buttons');
  console.log(' • on-Tertiary & on-Error: Dark text #111827 enforced for WCAG AA');
  console.log('────────────────────────────────────────────────────────────────\n');

  return { tokens, cssContent };
}

// Support CLI direct execution
const isCli = process.argv[1] && (
  process.argv[1] === fileURLToPath(import.meta.url) ||
  process.argv[1].endsWith('convert-tokens-to-css.js')
);

if (isCli) {
  const args = process.argv.slice(2);
  const userConfig = {};

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' || args[i] === '-i') {
      userConfig.inputFile = path.resolve(process.cwd(), args[++i]);
    } else if (args[i] === '--output' || args[i] === '-o') {
      userConfig.outputCssFile = path.resolve(process.cwd(), args[++i]);
    } else if (args[i] === '--json') {
      userConfig.outputJsonFile = path.resolve(process.cwd(), args[++i]);
    } else if (args[i] === '--no-rgb') {
      userConfig.includeRgbTriplets = false;
    } else if (args[i] === '--help' || args[i] === '-h') {
      console.log(`
Usage: node convert-tokens-to-css.js [options]

Options:
  -i, --input <path>     Path to DESIGN.md file (default: ./DESIGN.md)
  -o, --output <path>    Path to output CSS file (default: ./styles/peerconnect-tokens.css)
  --json <path>          Path to export JSON tokens (default: ./styles/tokens.json)
  --no-rgb               Disable generation of RGB channel triplets
  -h, --help             Show this help message
`);
      process.exit(0);
    }
  }

  convertDesignTokens(userConfig).catch((err) => {
    console.error('❌ Conversion Error:', err);
    process.exit(1);
  });
}
