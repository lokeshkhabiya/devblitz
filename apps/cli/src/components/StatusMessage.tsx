import React from 'react';
import { Box, Text } from 'ink';
import { symbols, spacing, colors } from '../utils/theme.js';

interface StatusMessageProps {
  variant: 'success' | 'error' | 'warning' | 'info';
  children: React.ReactNode;
}

export const StatusMessage: React.FC<StatusMessageProps> = ({ variant, children }) => {
  const getColor = () => {
    switch (variant) {
      case 'success': return colors.status.success;
      case 'error': return colors.status.error;
      case 'warning': return colors.status.warning;
      case 'info': return colors.status.info;
    }
  };

  const getPrefix = () => {
    switch (variant) {
      case 'success': return symbols.success;
      case 'error': return 'Error:';
      case 'warning': return 'Warning:';
      case 'info': return '';
    }
  };

  const prefix = getPrefix();
  const color = getColor();

  return (
    <Box>
      <Text>{spacing.indent}</Text>
      {prefix && (
        <Text color={color} dimColor={variant !== 'error'}>
          {prefix}{' '}
        </Text>
      )}
      <Text color={variant === 'error' ? color : undefined} dimColor={variant === 'info'}>
        {children}
      </Text>
    </Box>
  );
};
