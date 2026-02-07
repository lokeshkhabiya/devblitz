import React, { useState, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import { Spinner, StatusMessage } from '../components/index.js';
import { isAuthenticated } from '../utils/auth.js';
import { apiRequest } from '../utils/api.js';
import { spacing, symbols } from '../utils/theme.js';
import { join } from 'path';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { execa } from 'execa';
import fsExtra from 'fs-extra';
import os from 'os';

const { rmSync } = fsExtra;

const BOILERPLATE_REPO = 'https://github.com/lokeshkhabiya/vitest-boilerplate.git';

function getGlobalContestDir(contestId: string): string {
  const homeDir = os.homedir();
  return join(homeDir, '.devblitz', 'contests', contestId);
}

interface InitProps {
  contestId: string;
}

interface Step {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'done' | 'error';
}

export const Init: React.FC<InitProps> = ({ contestId }) => {
  const { exit } = useApp();
  const [steps, setSteps] = useState<Step[]>([
    { id: 'join', label: 'Joining contest', status: 'pending' },
    { id: 'setup', label: 'Setting up workspace', status: 'pending' },
    { id: 'deps', label: 'Installing dependencies', status: 'pending' },
  ]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const updateStep = (index: number, status: Step['status']) => {
    setSteps(prev => prev.map((s, i) => (i === index ? { ...s, status } : s)));
  };

  const cleanup = (dir: string) => {
    if (existsSync(dir)) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch (e) {
        // Ignore cleanup errors
      }
    }
  };

  useEffect(() => {
    const runInit = async () => {
      // Check authentication
      if (!isAuthenticated()) {
        setErrorMessage('Please login first: devblitz login');
        updateStep(0, 'error');
        setTimeout(() => exit(), 100);
        return;
      }

      const contestDir = getGlobalContestDir(contestId);

      try {
        // Step 1: Join contest
        updateStep(0, 'running');
        setCurrentStep(0);

        try {
          await apiRequest('post', `/api/contest/${contestId}/join`);
        } catch (err: any) {
          // If already registered, that's okay
          if (!err.message?.includes('already') && !err.message?.includes('registered')) {
            throw err;
          }
        }
        updateStep(0, 'done');

        // Step 2: Setup workspace
        updateStep(1, 'running');
        setCurrentStep(1);

        // Clean up if exists
        if (existsSync(contestDir)) {
          cleanup(contestDir);
        }

        mkdirSync(contestDir, { recursive: true });

        // Clone boilerplate silently
        await execa('git', ['clone', BOILERPLATE_REPO, contestDir], {
          stdio: 'pipe',
        });

        // Remove .git directory
        const gitDir = join(contestDir, '.git');
        if (existsSync(gitDir)) {
          rmSync(gitDir, { recursive: true, force: true });
        }
        updateStep(1, 'done');

        // Step 3: Install dependencies
        updateStep(2, 'running');
        setCurrentStep(2);

        // Detect package manager
        let packageManager = 'npm';
        try {
          await execa('npm', ['--version'], { stdio: 'pipe' });
        } catch {
          try {
            await execa('bun', ['--version'], { stdio: 'pipe' });
            packageManager = 'bun';
          } catch {
            try {
              await execa('pnpm', ['--version'], { stdio: 'pipe' });
              packageManager = 'pnpm';
            } catch {
              throw new Error('No package manager found');
            }
          }
        }

        await execa(packageManager, ['install'], {
          cwd: contestDir,
          stdio: 'pipe',
        });

        // Store config
        const config = {
          contestId,
          joinedAt: new Date().toISOString(),
          contestDir,
        };

        const configDir = join(os.homedir(), '.devblitz', 'config');
        mkdirSync(configDir, { recursive: true });
        writeFileSync(
          join(configDir, `${contestId}.json`),
          JSON.stringify(config, null, 2)
        );

        updateStep(2, 'done');
        setIsDone(true);
      } catch (err: any) {
        cleanup(contestDir);
        setErrorMessage(err.message || 'Failed to initialize contest');
        updateStep(currentStep, 'error');
      }
    };

    runInit();
  }, [contestId, exit]);

  const renderStep = (step: Step) => {
    let symbol = ' ';
    let color: string | undefined = undefined;
    let dimColor = true;

    if (step.status === 'done') {
      symbol = symbols.success;
      color = 'green';
    } else if (step.status === 'error') {
      symbol = symbols.error;
      color = 'red';
      dimColor = false;
    } else if (step.status === 'running') {
      return (
        <Box key={step.id}>
          <Spinner label={step.label + '...'} />
        </Box>
      );
    }

    return (
      <Box key={step.id}>
        <Text>{spacing.indent}</Text>
        <Text color={color} dimColor={dimColor && step.status === 'done'}>
          {symbol}
        </Text>
        <Text> </Text>
        <Text dimColor={step.status === 'pending'}>{step.label}</Text>
      </Box>
    );
  };

  return (
    <Box flexDirection="column" paddingTop={1}>
      {steps.map(renderStep)}

      {errorMessage && (
        <Box marginTop={1}>
          <StatusMessage variant="error">{errorMessage}</StatusMessage>
        </Box>
      )}

      {isDone && (
        <Box flexDirection="column" marginTop={1}>
          <Text>{spacing.indent}Ready. Run </Text>
          <Text dimColor>{spacing.indent}devblitz run {'<chapter-uuid>'}</Text>
        </Box>
      )}
    </Box>
  );
};

export default Init;
