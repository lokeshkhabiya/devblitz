import React from 'react';
import { Box, Text } from 'ink';

interface HeaderProps {
  title: string;
  subtitle?: string;
  rightText?: string;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle, rightText }) => {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box justifyContent="space-between">
        <Text bold>{title}</Text>
        {rightText && <Text dimColor>{rightText}</Text>}
      </Box>
      {subtitle && (
        <Box>
          <Text dimColor>{subtitle}</Text>
        </Box>
      )}
    </Box>
  );
};
