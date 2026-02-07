import React, { useState, useEffect } from 'react';
import { Box, Text, useApp } from 'ink';
import { Spinner, StatusMessage, Header, Table } from '../components/index.js';
import { isAuthenticated, getCurrentUser } from '../utils/auth.js';
import { apiRequest } from '../utils/api.js';
import { spacing } from '../utils/theme.js';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import os from 'os';

function getContestConfig(contestId: string): any {
  const configPath = join(os.homedir(), '.devblitz', 'config', `${contestId}.json`);
  if (!existsSync(configPath)) {
    return null;
  }
  return JSON.parse(readFileSync(configPath, 'utf-8'));
}

function formatTimeRemaining(ms: number): string {
  if (ms <= 0) return 'Ended';
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

interface StatusProps {
  contestId: string;
}

interface ChapterData {
  name: string;
  tests: string;
  status: string;
}

type StatusStep = 'loading' | 'done' | 'error';

export const Status: React.FC<StatusProps> = ({ contestId }) => {
  const { exit } = useApp();
  const [step, setStep] = useState<StatusStep>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [statusData, setStatusData] = useState<any>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      // Check authentication
      if (!isAuthenticated()) {
        setErrorMessage('Please login first: devblitz login');
        setStep('error');
        setTimeout(() => exit(), 100);
        return;
      }

      // Verify contest is initialized
      const contestConfig = getContestConfig(contestId);
      if (!contestConfig) {
        setErrorMessage(`Contest ${contestId} not initialized. Run 'devblitz init ${contestId}' first`);
        setStep('error');
        setTimeout(() => exit(), 100);
        return;
      }

      try {
        const response = await apiRequest<{ success: boolean; data: any }>(
          'get',
          `/api/contest/${contestId}/participant-status`
        );

        if (response.success && response.data) {
          setStatusData(response.data);
          setStep('done');
        } else {
          throw new Error('Failed to fetch status');
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to fetch status');
        setStep('error');
      }
    };

    fetchStatus();
  }, [contestId, exit]);

  if (step === 'loading') {
    return (
      <Box flexDirection="column" paddingTop={1}>
        <Spinner label="Loading status..." />
      </Box>
    );
  }

  if (step === 'error') {
    return (
      <Box flexDirection="column" paddingTop={1}>
        <StatusMessage variant="error">{errorMessage}</StatusMessage>
      </Box>
    );
  }

  const contest = statusData?.contest;
  const participant = statusData?.participant;
  const chapters = statusData?.chapters || [];
  const recentSubmissions = statusData?.recentSubmissions || [];

  // Format chapter data for table
  const chapterTableData = chapters.map((ch: any) => {
    const name = ch.name || `Chapter ${ch.order || '?'}`;
    return {
      name: name.length > 18 ? name.slice(0, 15) + '...' : name,
      tests: `${ch.passedTests || 0}/${ch.totalTests || 0}`,
      status: ch.status === 'completed' ? 'complete' : ch.status === 'in-progress' ? 'in progress' : 'locked',
    };
  });

  // Format submission data for table
  const submissionTableData = recentSubmissions.slice(0, 3).map((sub: any) => ({
    chapter: sub.chapterName?.length > 18 ? sub.chapterName.slice(0, 15) + '...' : sub.chapterName,
    score: `${sub.passed}/${sub.total}`,
    time: formatRelativeTime(sub.submittedAt),
  }));

  const contestStatus = contest?.status?.toLowerCase() || 'unknown';

  return (
    <Box flexDirection="column" paddingTop={1}>
      {/* Contest Header */}
      <Header
        title={contest?.name || 'Contest'}
        rightText={contestStatus}
      />

      {/* Stats */}
      <Box flexDirection="column" marginBottom={1}>
        <Box>
          <Text>{spacing.indent}{'Rank'.padEnd(15)}</Text>
          <Text>#{participant?.rank || '-'} of {participant?.totalParticipants || '-'}</Text>
        </Box>
        <Box>
          <Text>{spacing.indent}{'Score'.padEnd(15)}</Text>
          <Text>{participant?.totalScore || 0} pts</Text>
        </Box>
        <Box>
          <Text>{spacing.indent}{'Progress'.padEnd(15)}</Text>
          <Text>{participant?.chaptersCompleted || 0}/{participant?.totalChapters || 0} chapters</Text>
        </Box>
      </Box>

      {/* Chapters Table */}
      {chapterTableData.length > 0 && (
        <Box flexDirection="column" marginBottom={1}>
          <Table
            columns={[
              { key: 'name', header: 'Chapter', width: 20 },
              { key: 'tests', header: 'Tests', width: 10 },
              { key: 'status', header: 'Status', width: 12 },
            ]}
            data={chapterTableData}
          />
        </Box>
      )}

      {/* Recent Submissions */}
      {submissionTableData.length > 0 && (
        <Box flexDirection="column">
          <Box>
            <Text>{spacing.indent}</Text>
            <Text dimColor>Recent submissions</Text>
          </Box>
          <Table
            columns={[
              { key: 'chapter', header: '', width: 20 },
              { key: 'score', header: '', width: 10 },
              { key: 'time', header: '', width: 12, align: 'right' },
            ]}
            data={submissionTableData}
            showHeader={false}
          />
        </Box>
      )}
    </Box>
  );
};

export default Status;
