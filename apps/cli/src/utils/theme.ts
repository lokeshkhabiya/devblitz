// Theme constants for Claude Code-style CLI
// Modern, minimal, elegant design

export const colors = {
  // Primary palette - understated, professional
  text: {
    primary: 'white',
    secondary: 'gray',
    muted: 'dim',
  },

  // Status colors - subtle, not shouty
  status: {
    success: 'green',
    error: 'red',
    warning: 'yellow',
    info: 'cyan',
  },

  // UI elements
  border: 'gray',
  highlight: 'cyan',
  spinner: 'cyan',
} as const;

export const symbols = {
  success: '\u2713',     // ✓ checkmark
  error: '\u2717',       // ✗ x mark
  bullet: '\u2022',      // • bullet
  arrow: '\u203A',       // › right arrow
  pending: '\u2219',     // ∙ small bullet
} as const;

export const spacing = {
  indent: '  ',          // 2-space indent for hierarchy
} as const;
