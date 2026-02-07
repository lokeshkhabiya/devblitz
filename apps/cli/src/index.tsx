#!/usr/bin/env node

import React from 'react';
import { render } from 'ink';
import { program } from 'commander';
import { Login } from './commands/login.js';
import { Init } from './commands/init.js';
import { Run } from './commands/run.js';
import { Status } from './commands/status.js';
import { HelpView } from './components/HelpView.js';

// Pre-process arguments to handle help flags
const args = process.argv.slice(2);

// If no arguments or just --help/-h, show our custom help
if (args.length === 0 || (args.length === 1 && (args[0] === '--help' || args[0] === '-h'))) {
  render(React.createElement(HelpView, {}));
  process.exit(0);
}

// Handle help <command>
if (args[0] === 'help') {
  render(React.createElement(HelpView, { command: args[1] }));
  process.exit(0);
}

program
  .name('devblitz')
  .description('CLI for DevBlitz coding contests')
  .version('1.0.0')
  .allowUnknownOption(false);

program
  .command('login')
  .description('Authenticate with DevBlitz')
  .option('-l, --logout', 'Log out from DevBlitz')
  .action((options) => {
    render(React.createElement(Login, { logoutFlag: options.logout }));
  });

program
  .command('init <contestId>')
  .description('Join a contest and setup environment')
  .action((contestId: string) => {
    render(React.createElement(Init, { contestId }));
  });

program
  .command('run <chapterUuid>')
  .description('Run tests for a chapter')
  .action((chapterUuid: string) => {
    render(React.createElement(Run, { chapterUuid }));
  });

program
  .command('status <contestId>')
  .description('Show your contest progress')
  .action((contestId: string) => {
    render(React.createElement(Status, { contestId }));
  });

// Handle unknown commands
program.on('command:*', () => {
  render(React.createElement(HelpView, {}));
  process.exit(1);
});

// Parse arguments
program.parse();
