import React from 'react';
import { Box, Text } from 'ink';
import { spacing } from '../utils/theme.js';

interface Column {
  key: string;
  header: string;
  width?: number;
  align?: 'left' | 'right';
}

interface TableProps {
  columns: Column[];
  data: Record<string, string | number>[];
  showHeader?: boolean;
}

export const Table: React.FC<TableProps> = ({ columns, data, showHeader = true }) => {
  // Calculate column widths based on content if not specified
  const getColumnWidth = (col: Column): number => {
    if (col.width) return col.width;
    const headerLen = col.header.length;
    const maxDataLen = data.reduce((max, row) => {
      const val = String(row[col.key] ?? '');
      return Math.max(max, val.length);
    }, 0);
    return Math.max(headerLen, maxDataLen) + 2;
  };

  const formatCell = (value: string | number | undefined, width: number, align: 'left' | 'right' = 'left'): string => {
    const str = String(value ?? '');
    if (align === 'right') {
      return str.padStart(width);
    }
    return str.padEnd(width);
  };

  return (
    <Box flexDirection="column">
      {showHeader && (
        <Box>
          <Text>{spacing.indent}</Text>
          {columns.map((col, i) => (
            <Text key={col.key} dimColor>
              {formatCell(col.header, getColumnWidth(col), col.align)}
            </Text>
          ))}
        </Box>
      )}
      {data.map((row, rowIndex) => (
        <Box key={rowIndex}>
          <Text>{spacing.indent}</Text>
          {columns.map((col, i) => (
            <Text key={col.key}>
              {formatCell(row[col.key], getColumnWidth(col), col.align)}
            </Text>
          ))}
        </Box>
      ))}
    </Box>
  );
};
