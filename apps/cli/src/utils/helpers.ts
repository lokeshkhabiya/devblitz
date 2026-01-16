import ora from "ora";
import chalk from "chalk";

export function createSpinner(text: string) {
    return ora({
        text,
        spinner: "dots",
    });
}

export function success(message: string) {
    console.log(chalk.green(`✓ ${message}`));
}

export function error(message: string) {
    console.error(chalk.red(`✗ ${message}`));
}

export function info(message: string) {
    console.log(chalk.blue(`ℹ ${message}`));
}

export function warn(message: string) {
    console.warn(chalk.yellow(`⚠ ${message}`));
}

export function formatTimeRemaining(ms: number): string {
    if (ms <= 0) return "Contest ended";

    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
}
