import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import { spacing } from '../utils/theme.js';

const FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

interface SpinnerProps {
  label?: string;
}

/**
 * Simple spinner using only Ink + React. Avoids @inkjs/ui's Spinner to prevent
 * "Invalid hook call" when multiple React copies exist (e.g. React 18 from Ink
 * vs React 19 elsewhere in the monorepo).
 */
export const Spinner: React.FC<SpinnerProps> = ({ label }) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setFrame((f) => (f + 1) % FRAMES.length);
    }, 80);
    return () => clearInterval(t);
  }, []);

  return (
    <Box>
      <Text dimColor>{spacing.indent}{FRAMES[frame]}</Text>
      {label && <Text dimColor> {label}</Text>}
    </Box>
  );
};
