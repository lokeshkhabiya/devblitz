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
        const resolvedPath = path.startsWith("/") ? path : join(root, path);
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
    const resolvedPath = path.startsWith("/") ? path : join(root, path);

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
                setTimeout(
                    () =>
                        reject(
                            new Error(`Command timed out after ${timeout}ms`)
                        ),
                    timeout
                )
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
 *
 * Supports both absolute URLs (http://localhost:8000/api/endpoint) and
 * relative URLs (/api/endpoint) which will be resolved to localhost:8000.
 */
export async function httpRequest(options: {
    method: string;
    url: string;
    headers?: Record<string, string>;
    body?: any;
}): Promise<{ status: number; headers: Record<string, string>; body: any }> {
    const { method, url, headers = {}, body } = options;

    // Validate URL is not empty
    if (!url || typeof url !== "string" || url.trim() === "") {
        throw new Error("URL cannot be empty");
    }

    // Handle relative URLs - convert to absolute localhost URL
    let absoluteUrl: string;
    if (url.startsWith("http://") || url.startsWith("https://")) {
        absoluteUrl = url;
    } else {
        // Relative URL - resolve to localhost
        const baseUrl = process.env.DEVBLITZ_API_URL || "http://localhost:8000";
        // Remove trailing slash from baseUrl if present
        const cleanBaseUrl = baseUrl.endsWith("/")
            ? baseUrl.slice(0, -1)
            : baseUrl;
        // Ensure url starts with /
        const path = url.startsWith("/") ? url : `/${url}`;
        absoluteUrl = `${cleanBaseUrl}${path}`;
    }

    // Security: Only allow localhost requests
    let urlObj: URL;
    try {
        urlObj = new URL(absoluteUrl);
    } catch (error: any) {
        throw new Error(
            `Invalid URL format: ${absoluteUrl}. Error: ${error.message}`
        );
    }

    const hostname = urlObj.hostname.toLowerCase();
    const allowedHosts = ["localhost", "127.0.0.1", "0.0.0.0", "[::1]", "::1"];

    if (!allowedHosts.includes(hostname)) {
        throw new Error(
            `Network requests are only allowed to localhost. Attempted: ${hostname}. ` +
                `Use relative URLs like '/api/endpoint' or absolute localhost URLs like 'http://localhost:8000/api/endpoint'`
        );
    }

    // Build fetch options
    const fetchOptions: RequestInit = {
        method: method.toUpperCase(),
        headers: {
            "Content-Type": "application/json",
            ...headers,
        },
    };

    // Handle request body
    if (body !== undefined && body !== null) {
        if (typeof body === "string") {
            fetchOptions.body = body;
        } else {
            fetchOptions.body = JSON.stringify(body);
        }
    }

    try {
        const response = await fetch(absoluteUrl, fetchOptions);

        // Extract response headers
        const responseHeaders: Record<string, string> = {};
        response.headers.forEach((value, key) => {
            responseHeaders[key] = value;
        });

        // Parse response body based on content type
        let responseBody: any;
        const contentType = response.headers.get("content-type") || "";

        if (contentType.includes("application/json")) {
            try {
                const text = await response.text();
                responseBody = text ? JSON.parse(text) : null;
            } catch (parseError) {
                // If JSON parsing fails, return raw text
                responseBody = await response.text();
            }
        } else {
            responseBody = await response.text();
        }

        return {
            status: response.status,
            headers: responseHeaders,
            body: responseBody,
        };
    } catch (error: any) {
        // Provide more helpful error messages
        if (
            error.message.includes("fetch failed") ||
            error.message.includes("ECONNREFUSED")
        ) {
            throw new Error(
                `HTTP request failed: Could not connect to ${absoluteUrl}. ` +
                    `Make sure the server is running on ${urlObj.hostname}:${
                        urlObj.port || "8000"
                    }. ` +
                    `Original error: ${error.message}`
            );
        }
        throw new Error(`HTTP request failed: ${error.message}`);
    }
}
