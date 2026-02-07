import React, { useState, useEffect } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import { TextInput, PasswordInput, Select } from '@inkjs/ui';
import { Spinner, StatusMessage } from '../components/index.js';
import { login, logout, getCurrentUser, isAuthenticated } from '../utils/auth.js';
import { spacing } from '../utils/theme.js';

interface LoginProps {
  logoutFlag?: boolean;
}

type Step = 'check' | 'confirm-logout' | 'email' | 'password' | 'authenticating' | 'done' | 'error';

export const Login: React.FC<LoginProps> = ({ logoutFlag }) => {
  const { exit } = useApp();
  const [step, setStep] = useState<Step>('check');
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);

  useEffect(() => {
    // Handle logout flag
    if (logoutFlag) {
      logout();
      setSuccessMessage('Logged out');
      setStep('done');
      setTimeout(() => exit(), 100);
      return;
    }

    // Check if already authenticated
    if (isAuthenticated()) {
      const user = getCurrentUser();
      if (user) {
        setCurrentUserEmail(user.email);
        setStep('confirm-logout');
        return;
      }
    }

    setStep('email');
  }, [logoutFlag, exit]);

  const handleEmailSubmit = (value: string) => {
    if (!value || !value.includes('@')) {
      setErrorMessage('Please enter a valid email');
      return;
    }
    setEmail(value);
    setStep('password');
  };

  const handlePasswordSubmit = async (value: string) => {
    if (!value || value.length < 1) {
      setErrorMessage('Password cannot be empty');
      return;
    }
    setStep('authenticating');

    try {
      const authResponse = await login({ email, password: value });
      setSuccessMessage(`Logged in as ${authResponse.user.email}`);
      setStep('done');
      setTimeout(() => exit(), 100);
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed');
      setStep('error');
      setTimeout(() => exit(), 100);
    }
  };

  const handleLogoutChoice = (value: string) => {
    if (value === 'yes') {
      logout();
      setSuccessMessage('Logged out');
    }
    setStep('done');
    setTimeout(() => exit(), 100);
  };

  return (
    <Box flexDirection="column" paddingTop={1}>
      {step === 'check' && (
        <Spinner label="Checking authentication..." />
      )}

      {step === 'confirm-logout' && (
        <>
          <StatusMessage variant="info">
            Logged in as {currentUserEmail}
          </StatusMessage>
          <Box marginTop={1}>
            <Text>{spacing.indent}Log out? </Text>
            <Select
              options={[
                { label: 'No', value: 'no' },
                { label: 'Yes', value: 'yes' },
              ]}
              onChange={handleLogoutChoice}
            />
          </Box>
        </>
      )}

      {step === 'email' && (
        <Box flexDirection="column">
          <Box>
            <Text>{spacing.indent}Email: </Text>
            <TextInput
              placeholder="you@example.com"
              onSubmit={handleEmailSubmit}
            />
          </Box>
          {errorMessage && (
            <StatusMessage variant="error">{errorMessage}</StatusMessage>
          )}
        </Box>
      )}

      {step === 'password' && (
        <Box flexDirection="column">
          <Box>
            <Text dimColor>{spacing.indent}Email: {email}</Text>
          </Box>
          <Box>
            <Text>{spacing.indent}Password: </Text>
            <PasswordInput
              placeholder=""
              onSubmit={handlePasswordSubmit}
            />
          </Box>
          {errorMessage && (
            <StatusMessage variant="error">{errorMessage}</StatusMessage>
          )}
        </Box>
      )}

      {step === 'authenticating' && (
        <Box flexDirection="column">
          <Box>
            <Text dimColor>{spacing.indent}Email: {email}</Text>
          </Box>
          <Box>
            <Text dimColor>{spacing.indent}Password: {'*'.repeat(8)}</Text>
          </Box>
          <Box marginTop={1}>
            <Spinner label="Authenticating..." />
          </Box>
        </Box>
      )}

      {step === 'done' && successMessage && (
        <StatusMessage variant="success">{successMessage}</StatusMessage>
      )}

      {step === 'error' && (
        <StatusMessage variant="error">{errorMessage}</StatusMessage>
      )}
    </Box>
  );
};

export default Login;
