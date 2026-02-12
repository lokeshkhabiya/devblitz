import React, { useState, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import { Spinner, StatusMessage, Header, TestResultLine, ProgressBar } from '../components/index.js';
import { isAuthenticated } from '../utils/auth.js';
import { apiRequest } from '../utils/api.js';
import { spacing, symbols } from '../utils/theme.js';
import { join, dirname, resolve } from 'path';
import { writeFileSync, mkdirSync, existsSync, readFileSync, unlinkSync } from 'fs';
import { execa } from 'execa';
import { createHash } from 'crypto';
import axios from 'axios';
import os from 'os';
import fsExtra from 'fs-extra';
import { fileURLToPath } from 'url';

function getGlobalContestDir(contestId: string): string {
  const homeDir = os.homedir();
  return join(homeDir, '.devblitz', 'contests', contestId);
}

function getContestConfig(contestId: string): any {
  const configPath = join(os.homedir(), '.devblitz', 'config', `${contestId}.json`);
  if (!existsSync(configPath)) {
    return null;
  }
  return JSON.parse(readFileSync(configPath, 'utf-8'));
}

interface TestCase {
  testNumber: number;
  name: string;
  status: 'passed' | 'failed';
  duration?: number;
  error?: string;
}

interface TestResult {
  passed: number;
  failed: number;
  total: number;
  testCases: TestCase[];
  executionTime: number;
}

interface RunProps {
  chapterUuid: string;
}

type RunStep = 'loading' | 'fetching' | 'running' | 'submitting' | 'done' | 'error';

export const Run: React.FC<RunProps> = ({ chapterUuid }) => {
  const { exit } = useApp();
  const [step, setStep] = useState<RunStep>('loading');
  const [chapterName, setChapterName] = useState('');
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [totalTests, setTotalTests] = useState(0);
  const [results, setResults] = useState<TestResult | null>(null);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Parse vitest JSON output
  const parseVitestJsonOutput = (output: string): TestResult => {
    console.log('parseVitestJsonOutput', output);
    const result: TestResult = {
      passed: 0,
      failed: 0,
      total: 0,
      testCases: [],
      executionTime: 0,
    };

    try {
      const lines = output.split('\n');
      let data: any = null;

      // Find JSON line with test results
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('{') && trimmed.includes('"numTotalTests"')) {
          try {
            data = JSON.parse(trimmed);
            break;
          } catch (e) {
            continue;
          }
        }
      }

      if (!data) {
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('{') && trimmed.includes('"testResults"')) {
            try {
              data = JSON.parse(trimmed);
              break;
            } catch (e) {
              continue;
            }
          }
        }
      }

      if (!data) {
        const jsonMatch = output.match(/\{[\s\S]*"numTotalTests"[\s\S]*\}/);
        if (jsonMatch) {
          try {
            data = JSON.parse(jsonMatch[0]);
          } catch (e) {
            // Continue to fallback
          }
        }
      }

      if (data) {
        if (typeof data.numTotalTests === 'number' && data.numTotalTests > 0) {
          result.total = data.numTotalTests;
          result.passed = data.numPassedTests || 0;
          result.failed = data.numFailedTests || 0;
        }

        if (data.testResults && Array.isArray(data.testResults)) {
          let testNumber = 0;

          data.testResults.forEach((file: any) => {
            if (file.assertionResults && Array.isArray(file.assertionResults)) {
              file.assertionResults.forEach((test: any) => {
                testNumber++;

                const testCase: TestCase = {
                  testNumber,
                  name: test.title || test.fullName || `Test ${testNumber}`,
                  status: test.status === 'passed' ? 'passed' : 'failed',
                  duration: test.duration || 0,
                };

                if (testCase.status === 'failed') {
                  const errorMatch = test.failureMessages?.[0]?.match(/(\w+Error)/);
                  testCase.error = errorMatch ? errorMatch[1] : 'AssertionError';
                }

                result.testCases.push(testCase);
              });
            }
          });

          // Always derive passed/failed/total from parsed testCases so summary matches the list
          if (result.testCases.length > 0) {
            result.total = result.testCases.length;
            result.passed = result.testCases.filter(tc => tc.status === 'passed').length;
            result.failed = result.testCases.filter(tc => tc.status === 'failed').length;
          }

          result.executionTime = data.testResults.reduce(
            (sum: number, file: any) => sum + (file.duration || 0),
            0
          );
        }
      }
    } catch (err) {
      // Fallback to text parsing
      return parseVitestTextOutput(output);
    }

    return result;
  };

  const parseVitestTextOutput = (output: string): TestResult => {
    const result: TestResult = {
      passed: 0,
      failed: 0,
      total: 0,
      testCases: [],
      executionTime: 0,
    };

    try {
      const lines = output.split('\n');
      let testNumber = 0;

      for (const line of lines) {
        const testMatch = line.match(/^[\s]*(✓|✗|PASS|FAIL)\s+(.+?)\s*(?:\((\d+)ms\))?$/);

        if (testMatch) {
          testNumber++;
          const isPassed = testMatch[1] === '✓' || testMatch[1] === 'PASS';
          const testName = testMatch[2]?.trim() || `Test ${testNumber}`;
          const duration = testMatch[3] ? parseInt(testMatch[3]) : undefined;

          const testCase: TestCase = {
            testNumber,
            name: testName,
            status: isPassed ? 'passed' : 'failed',
            duration,
          };

          if (!isPassed) {
            result.failed++;
            testCase.error = 'AssertionError';
          } else {
            result.passed++;
          }

          result.testCases.push(testCase);
        }

        const summaryMatch = line.match(/Tests\s+(\d+)\s+passed.*?(\d+)\s+failed/);
        if (summaryMatch && summaryMatch[1] && summaryMatch[2]) {
          result.passed = parseInt(summaryMatch[1]);
          result.failed = parseInt(summaryMatch[2]);
          result.total = result.passed + result.failed;
        }

        const timeMatch = line.match(/Time\s+(\d+)ms/);
        if (timeMatch && timeMatch[1]) {
          result.executionTime = parseInt(timeMatch[1]);
        }
      }

      if (result.testCases.length === 0 && result.total > 0) {
        for (let i = 1; i <= result.total; i++) {
          result.testCases.push({
            testNumber: i,
            name: `Test ${i}`,
            status: i <= result.passed ? 'passed' : 'failed',
          });
        }
      }
    } catch (err) {
      console.error('Error parsing test output:', err);
    }

    return result;
  };

  useEffect(() => {
    const runTests = async () => {
      if (!isAuthenticated()) {
        setErrorMessage('Please login first: devblitz login');
        setStep('error');
        return;
      }

      let testFilePath: string | null = null;

      try {
        // Step 1: Fetch test file
        setStep('fetching');

        const testFileResponse = await apiRequest<{
          success: boolean;
          data: {
            downloadUrl: string;
            hash: string;
            contestId: string;
            chapterName: string;
          };
        }>('get', `/api/contest/chapters/${chapterUuid}/test-file`);

        if (!testFileResponse.success || !testFileResponse.data) {
          throw new Error('Failed to fetch test file');
        }

        const { downloadUrl, hash: expectedHash, contestId, chapterName: name } = testFileResponse.data;
        setChapterName(name);

        const contestConfig = getContestConfig(contestId);
        if (!contestConfig) {
          throw new Error(`Contest ${contestId} not initialized. Run 'devblitz init ${contestId}' first`);
        }

        const contestDir = getGlobalContestDir(contestId);
        if (!existsSync(contestDir)) {
          throw new Error(`Contest directory not found. Run 'devblitz init ${contestId}' again`);
        }

        // Clean up any stale test files from previous runs
        const testsDir = join(contestDir, 'tests');
        if (existsSync(testsDir)) {
          fsExtra.removeSync(testsDir);
        }

        const fileResponse = await axios.get(downloadUrl, { responseType: 'text' });
        const testFileContent = fileResponse.data;

        const actualHash = createHash('sha256').update(testFileContent).digest('hex');
        if (actualHash !== expectedHash) {
          throw new Error('Test file verification failed. Please try again.');
        }

        mkdirSync(testsDir, { recursive: true });

        testFilePath = join(testsDir, `chapter-${chapterUuid}.test.ts`);
        writeFileSync(testFilePath, testFileContent, 'utf-8');

        // Handle testkit
        const packageJsonPath = join(contestDir, 'package.json');
        if (existsSync(packageJsonPath)) {
          const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
          const hasTestkit =
            packageJson.dependencies?.['@lokeshhh/testkit'] ||
            packageJson.devDependencies?.['@lokeshhh/testkit'];

          if (!hasTestkit && testFileContent.includes('@lokeshhh/testkit')) {
            let testkitSourceDir: string | null = null;

            const envTestkitPath = process.env.DEVBLITZ_TESTKIT_PATH;
            if (envTestkitPath && existsSync(envTestkitPath)) {
              testkitSourceDir = envTestkitPath;
            }

            if (!testkitSourceDir) {
              const currentFileUrl = import.meta.url;
              const currentFilePath = fileURLToPath(currentFileUrl);
              const cliCommandsDir = dirname(currentFilePath);
              const cliSrcDir = dirname(cliCommandsDir);
              const cliPackageDir = dirname(dirname(cliSrcDir));

              const cliNodeModulesTestkit = join(cliPackageDir, 'node_modules', '@lokeshhh', 'testkit');
              if (existsSync(cliNodeModulesTestkit)) {
                testkitSourceDir = cliNodeModulesTestkit;
              } else {
                const workspaceRoot = join(cliPackageDir, '..', '..');
                const workspaceTestkit = join(workspaceRoot, 'apps', 'testkit');
                if (existsSync(workspaceTestkit)) {
                  testkitSourceDir = workspaceTestkit;
                }
              }
            }

            if (!testkitSourceDir) {
              let cwd = process.cwd();
              const root = resolve('/');
              while (cwd !== root) {
                const testkitPath = join(cwd, 'apps', 'testkit');
                if (existsSync(testkitPath)) {
                  testkitSourceDir = testkitPath;
                  break;
                }
                const parent = resolve(cwd, '..');
                if (parent === cwd) break;
                cwd = parent;
              }
            }

            if (testkitSourceDir && existsSync(testkitSourceDir)) {
              const testkitDestDir = join(contestDir, 'node_modules', '@lokeshhh', 'testkit');
              mkdirSync(testkitDestDir, { recursive: true });

              const testkitPackageJson = JSON.parse(readFileSync(join(testkitSourceDir, 'package.json'), 'utf-8'));
              const cleanPackageJson = { ...testkitPackageJson, devDependencies: {} };
              writeFileSync(join(testkitDestDir, 'package.json'), JSON.stringify(cleanPackageJson, null, 2));

              const distSource = join(testkitSourceDir, 'dist');
              const distDest = join(testkitDestDir, 'dist');
              if (existsSync(distSource)) {
                fsExtra.copySync(distSource, distDest);
              }
            }
          }
        }

        // Step 2: Run tests
        setStep('running');

        const testArgs = [
          'vitest',
          'run',
          testFilePath,
          '--reporter=json',
          '--reporter=verbose',
          '--no-coverage',
        ];

        let testOutput = '';
        const startTime = Date.now();

        try {
          const result = await execa('npx', testArgs, {
            cwd: contestDir,
            timeout: 120000,
            stdio: 'pipe',
            reject: false,
          });

          testOutput = result.stdout + '\n' + result.stderr;
        } catch (err: any) {
          testOutput = (err.stdout || '') + '\n' + (err.stderr || '');
        }

        const endTime = Date.now();

        const parsedResults = parseVitestJsonOutput(testOutput);
        if (!parsedResults.executionTime) {
          parsedResults.executionTime = endTime - startTime;
        }

        // Check for transform/parse errors in test output
        let transformError: string | null = null;
        try {
          const lines = testOutput.split('\n');
          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('{') && trimmed.includes('"testResults"')) {
              try {
                const data = JSON.parse(trimmed);
                if (data.testResults && Array.isArray(data.testResults)) {
                  for (const fileResult of data.testResults) {
                    if (fileResult.message && (
                      fileResult.message.includes('Transform failed') ||
                      fileResult.message.includes('Unterminated string literal') ||
                      fileResult.message.includes('ERROR:')
                    )) {
                      transformError = fileResult.message;
                      break;
                    }
                  }
                }
              } catch (e) {
                // Continue checking other lines
              }
            }
          }
        } catch (e) {
          // Fallback to string matching
          if (testOutput.includes('Transform failed') || 
              testOutput.includes('Unterminated string literal') ||
              testOutput.includes('ERROR:')) {
            transformError = 'Test file has syntax errors';
          }
        }

        setResults(parsedResults);
        setTestCases(parsedResults.testCases);
        setTotalTests(parsedResults.total);

        // Step 3: Submit results (only if tests actually ran)
        if (parsedResults.total > 0) {
          setStep('submitting');

          try {
            const submissionResponse = await apiRequest<{
              success: boolean;
              data: {
                submissionId: string;
                score: number;
                rank: number;
                improvement?: {
                  scoreDelta: number;
                  rankDelta: number;
                };
              };
            }>('post', `/api/contest/chapters/${chapterUuid}/submit`, {
              passed: parsedResults.passed,
              failed: parsedResults.failed,
              total: parsedResults.total,
              testCases: parsedResults.testCases,
              executionTime: parsedResults.executionTime,
              timestamp: new Date().toISOString(),
            });

            if (submissionResponse.success && submissionResponse.data) {
              setSubmissionResult(submissionResponse.data);
            }
          } catch (submitErr: any) {
            // Continue even if submission fails
            console.error('Failed to submit:', submitErr.message);
          }
        } else if (transformError) {
          // If no tests ran due to transform error, set error message
          const errorMsg = transformError.includes('Unterminated string literal')
            ? `Test file has a syntax error: ${transformError.split(':').pop()?.trim() || 'unterminated string literal'}. Please contact the contest organizer to fix the test file.`
            : `Test file has errors: ${transformError}. Please contact the contest organizer to fix the test file.`;
          setErrorMessage(errorMsg);
          setStep('error');
          return;
        }

        setStep('done');
      } catch (err: any) {
        if (err.response?.status === 404) {
          setErrorMessage('Chapter not found or you don\'t have access');
        } else if (err.response?.status === 403) {
          setErrorMessage('You must join the contest first');
        } else {
          setErrorMessage(err.message || 'Failed to run tests');
        }
        setStep('error');
      } finally {
        // Clean up test file after run (success or failure)
        if (testFilePath) {
          try {
            if (existsSync(testFilePath)) {
              unlinkSync(testFilePath);
            }
          } catch {
            // Best-effort cleanup
          }
        }
      }
    };

    runTests();
  }, [chapterUuid]);

  if (step === 'error') {
    return (
      <Box flexDirection="column" paddingTop={1}>
        <StatusMessage variant="error">{errorMessage}</StatusMessage>
      </Box>
    );
  }

  if (step === 'loading' || step === 'fetching') {
    return (
      <Box flexDirection="column" paddingTop={1}>
        <Spinner label="Fetching test file..." />
      </Box>
    );
  }

  if (step === 'running') {
    return (
      <Box flexDirection="column" paddingTop={1}>
        <Header title={chapterName || 'Running tests'} />
        <Spinner label="Running tests..." />
      </Box>
    );
  }

  if (step === 'submitting') {
    return (
      <Box flexDirection="column" paddingTop={1}>
        <Header title={chapterName || 'Tests'} rightText={`${results?.passed || 0}/${results?.total || 0} passed`} />

        {testCases.map((tc) => (
          <TestResultLine
            key={tc.testNumber}
            name={`test case ${tc.testNumber}`}
            status={tc.status}
            duration={tc.duration}
          />
        ))}

        <Box marginTop={1}>
          <Spinner label="Submitting results..." />
        </Box>
      </Box>
    );
  }

  // Done state
  const failedCount = results?.failed || 0;

  return (
    <Box flexDirection="column" paddingTop={1}>
      <Header title={chapterName || 'Tests'} rightText={`${results?.passed || 0}/${results?.total || 0} passed`} />

      {testCases.map((tc) => (
        <TestResultLine
          key={tc.testNumber}
          name={`test case ${tc.testNumber}`}
          status={tc.status}
          duration={tc.duration}
        />
      ))}

      {/* Test Results Summary */}
      <Box flexDirection="column" marginTop={1}>
        <Box>
          <Text>{spacing.indent}{'Tests'.padEnd(12)}</Text>
          <Text>
            <Text color="green">{results?.passed || 0} passed</Text>
            {failedCount > 0 && (
              <Text color="red">, {failedCount} failed</Text>
            )}
          </Text>
        </Box>
        {submissionResult && (
          <Box>
            <Text>{spacing.indent}{'Rank'.padEnd(12)}</Text>
            <Text>
              #{submissionResult.rank}
              {submissionResult.improvement?.rankDelta < 0 && (
                <Text color="green"> (+{Math.abs(submissionResult.improvement.rankDelta)})</Text>
              )}
            </Text>
          </Box>
        )}
      </Box>

      {failedCount > 0 && (
        <Box marginTop={1}>
          <Text dimColor>
            {spacing.indent}{failedCount} test{failedCount > 1 ? 's' : ''} failed. Unlock details on web dashboard.
          </Text>
        </Box>
      )}
    </Box>
  );
};

export default Run;
