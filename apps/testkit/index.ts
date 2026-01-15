import { existsSync, readFileSync, statSync } from "fs";
import { join, resolve } from "path";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

/**
 * Gets the project root directory by looking for common root markers
 * (package.json, .git, etc.) starting from the current working directory.
 */
export async function getProjectRoot(): Promise<string> {
  let current = process.cwd();
  const root = resolve("/");

  while (current !== root) {
    const markers = [
      "package.json",
      ".git",
      "pnpm-workspace.yaml",
      "turbo.json",
      ".devblitz",
    ];

    for (const marker of markers) {
      if (existsSync(join(current, marker))) {
        return current;
      }
    }

    const parent = resolve(current, "..");
    if (parent === current) break;
    current = parent;
  }

  // Fallback to current working directory
  return process.cwd();
}

/**
 * Checks if a file or directory exists at the given path.
 * Path can be absolute or relative to project root.
 */
export async function fileExists(path: string): Promise<boolean> {
  try {
    const root = await getProjectRoot();
    const resolvedPath = path.startsWith("/")
      ? path
      : join(root, path);
    return existsSync(resolvedPath);
  } catch {
    return false;
  }
}

/**
 * Reads a text file and returns its contents as a string.
 * Path can be absolute or relative to project root.
 */
export async function readText(path: string): Promise<string> {
  const root = await getProjectRoot();
  const resolvedPath = path.startsWith("/")
    ? path
    : join(root, path);

  if (!existsSync(resolvedPath)) {
    throw new Error(`File not found: ${resolvedPath}`);
  }

  const stats = statSync(resolvedPath);
  if (!stats.isFile()) {
    throw new Error(`Path is not a file: ${resolvedPath}`);
  }

  return readFileSync(resolvedPath, "utf-8");
}

/**
 * Runs a shell command safely with timeout and working directory options.
 * Returns exit code, stdout, and stderr.
 */
export async function runCommand(
  cmd: string,
  args: string[],
  options?: { cwd?: string; timeoutMs?: number }
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  const root = await getProjectRoot();
  const cwd = options?.cwd
    ? options.cwd.startsWith("/")
      ? options.cwd
      : join(root, options.cwd)
    : root;

  const command = `${cmd} ${args.join(" ")}`;
  const timeout = options?.timeoutMs ?? 30000; // Default 30 seconds

  try {
    const { stdout, stderr } = await Promise.race([
      execAsync(command, { cwd, maxBuffer: 10 * 1024 * 1024 }), // 10MB buffer
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`Command timed out after ${timeout}ms`)), timeout)
      ),
    ]);

    return {
      exitCode: 0,
      stdout: stdout || "",
      stderr: stderr || "",
    };
  } catch (error: any) {
    // execAsync throws on non-zero exit codes
    return {
      exitCode: error.code || 1,
      stdout: error.stdout || "",
      stderr: error.stderr || error.message || "",
    };
  }
}

/**
 * Makes an HTTP request to a URL. Only allows requests to localhost/127.0.0.1
 * for security. Returns status, headers, and parsed body.
 */
export async function httpRequest(options: {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: any;
}): Promise<{ status: number; headers: Record<string, string>; body: any }> {
  const { method, url, headers = {}, body } = options;

  // Security: Only allow localhost requests
  const urlObj = new URL(url);
  const hostname = urlObj.hostname.toLowerCase();
  const allowedHosts = ["localhost", "127.0.0.1", "0.0.0.0", "[::1]"];

  if (!allowedHosts.includes(hostname)) {
    throw new Error(
      `Network requests are only allowed to localhost. Attempted: ${hostname}`
    );
  }

  const fetchOptions: RequestInit = {
    method: method.toUpperCase(),
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  };

  if (body !== undefined) {
    fetchOptions.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  try {
    const response = await fetch(url, fetchOptions);
    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    let responseBody: any;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      responseBody = await response.json();
    } else {
      responseBody = await response.text();
    }

    return {
      status: response.status,
      headers: responseHeaders,
      body: responseBody,
    };
  } catch (error: any) {
    throw new Error(`HTTP request failed: ${error.message}`);
  }
}