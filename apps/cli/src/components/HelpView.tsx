import React from 'react';
import { Box, Text } from 'ink';
import { spacing } from '../utils/theme.js';

interface CommandHelp {
  name: string;
  description: string;
  usage?: string;
  options?: { flag: string; description: string }[];
  examples?: string[];
}

const commands: Record<string, CommandHelp> = {
  login: {
    name: 'login',
    description: 'authenticate with devblitz',
    usage: 'devblitz login [options]',
    options: [
      { flag: '-l, --logout', description: 'log out from current session' },
    ],
    examples: [
      'devblitz login',
      'devblitz login --logout',
    ],
  },
  init: {
    name: 'init',
    description: 'join contest and setup environment',
    usage: 'devblitz init <contest-id>',
    examples: [
      'devblitz init abc123',
    ],
  },
  run: {
    name: 'run',
    description: 'run tests for a chapter',
    usage: 'devblitz run <chapter-uuid>',
    examples: [
      'devblitz run chapter-uuid-here',
    ],
  },
  status: {
    name: 'status',
    description: 'show contest progress',
    usage: 'devblitz status <contest-id>',
    examples: [
      'devblitz status abc123',
    ],
  },
};

interface HelpViewProps {
  command?: string;
}

export const HelpView: React.FC<HelpViewProps> = ({ command }) => {
  if (command && commands[command]) {
    const cmd = commands[command];
    return (
      <Box flexDirection="column" paddingTop={1}>
        <Text bold>devblitz {cmd.name}</Text>
        <Text></Text>
        <Text dimColor>{cmd.description}</Text>
        <Text></Text>

        <Text bold>Usage</Text>
        <Text>{spacing.indent}$ {cmd.usage}</Text>
        <Text></Text>

        {cmd.options && cmd.options.length > 0 && (
          <>
            <Text bold>Options</Text>
            {cmd.options.map((opt, i) => (
              <Text key={i}>
                {spacing.indent}{opt.flag.padEnd(20)}{opt.description}
              </Text>
            ))}
            <Text></Text>
          </>
        )}

        {cmd.examples && cmd.examples.length > 0 && (
          <>
            <Text bold>Examples</Text>
            {cmd.examples.map((ex, i) => (
              <Text key={i} dimColor>{spacing.indent}$ {ex}</Text>
            ))}
          </>
        )}
      </Box>
    );
  }

  // Show all commands
  return (
    <Box flexDirection="column" paddingTop={1}>
      <Text bold>devblitz</Text>
      <Text></Text>

      <Text bold>Usage</Text>
      <Text>{spacing.indent}$ devblitz {'<command>'}</Text>
      <Text></Text>

      <Text bold>Commands</Text>
      <Text>{spacing.indent}{'login'.padEnd(22)}authenticate with devblitz</Text>
      <Text>{spacing.indent}{'init <contest-id>'.padEnd(22)}join contest and setup environment</Text>
      <Text>{spacing.indent}{'run <chapter-uuid>'.padEnd(22)}run tests for a chapter</Text>
      <Text>{spacing.indent}{'status <contest-id>'.padEnd(22)}show contest progress</Text>
      <Text></Text>

      <Text bold>Options</Text>
      <Text>{spacing.indent}{'-h, --help'.padEnd(22)}show help</Text>
      <Text>{spacing.indent}{'-v, --version'.padEnd(22)}show version</Text>
      <Text></Text>

      <Text dimColor>Run devblitz help {'<command>'} for more info</Text>
    </Box>
  );
};
