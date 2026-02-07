import React from 'react';
import { Box, Text } from 'ink';
import { ProgressBar as InkProgressBar } from '@inkjs/ui';
import { spacing, colors } from '../utils/theme.js';

interface ProgressBarProps {
  current: number;
  total: number;
  label?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ current, total, label }) => {
  const percentage = total > 0 ? current / total : 0;

  return (
    <Box flexDirection="column">
      {label && (
        <Box>
          <Text>{spacing.indent}</Text>
          <Text dimColor>{label}</Text>
        </Box>
      )}
      <Box>
        <Text>{spacing.indent}</Text>
        <Box width={30}>
          <InkProgressBar value={percentage} />
        </Box>
        <Text dimColor> {current}/{total}</Text>
      </Box>
    </Box>
  );
};
