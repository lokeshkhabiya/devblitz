import React from 'react';
import { Box, Text } from 'ink';
import { symbols, spacing, colors } from '../utils/theme.js';

interface TestResultLineProps {
  name: string;
  status: 'passed' | 'failed' | 'running' | 'pending';
  duration?: number;
}

export const TestResultLine: React.FC<TestResultLineProps> = ({ name, status, duration }) => {
  const getSymbol = () => {
    switch (status) {
      case 'passed': return symbols.success;
      case 'failed': return symbols.error;
      case 'running': return ' ';
      case 'pending': return ' ';
    }
  };

  const getColor = () => {
    switch (status) {
      case 'passed': return colors.status.success;
      case 'failed': return colors.status.error;
      case 'running': return colors.text.muted;
      case 'pending': return colors.text.muted;
    }
  };

  const symbol = getSymbol();
  const color = getColor();
  const durationStr = duration !== undefined ? `${duration}ms` : '';

  // Pad name to 50 chars for alignment
  const paddedName = name.length > 48 ? name.slice(0, 45) + '...' : name;

  return (
    <Box>
      <Text>{spacing.indent}</Text>
      <Text color={color} dimColor={status !== 'failed'}>
        {symbol}
      </Text>
      <Text> </Text>
      <Text dimColor={status === 'running' || status === 'pending'}>
        {status === 'running' ? 'running...' : paddedName}
      </Text>
      {durationStr && (
        <Text dimColor> {durationStr.padStart(8)}</Text>
      )}
    </Box>
  );
};
