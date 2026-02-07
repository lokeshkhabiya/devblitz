import React from 'react';
import { Box, Text } from 'ink';
import { Spinner as InkSpinner } from '@inkjs/ui';
import { spacing, colors } from '../utils/theme.js';

interface SpinnerProps {
  label?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({ label }) => {
  return (
    <Box>
      <Text dimColor>{spacing.indent}</Text>
      <InkSpinner />
      {label && <Text dimColor> {label}</Text>}
    </Box>
  );
};
