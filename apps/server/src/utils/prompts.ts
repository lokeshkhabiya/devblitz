export const generateContestChaptersPrompt = (
    rulesJsonString: string,
    prdText: string,
    name: string,
    description: string
) => {
    return `You are a QA agent for a fullstack dev contest platform. Given this extracted rules JSON from the PRD, generate a structured test plan divided into sequential chapters (each mapping to an API endpoint or foundational setup, e.g., DB models, /api/auth/signup).

Prioritize early chapters for foundational elements that can be tested independently, without relying on API routes, HTTP/WebSocket interactions, or specific framework implementations. These foundational chapters should focus on:

1. **Data Models & Schema Validation**: Test data structure definitions, field requirements, constraints, type validations, and relationships - whether using an ORM, ODM, or plain data structures.

2. **Core Business Logic**: Test pure functions, utility modules, validation logic, and domain-specific rules that operate independently of infrastructure.

3. **Data Access Layer**: Test basic CRUD operations, query logic, and data persistence mechanisms using whatever data access pattern the project employs (ORM methods, repository patterns, database clients, etc.).

4. **Configuration & Setup**: Test environment configuration, initialization logic, and foundational setup that other components depend on.

Later chapters can build on these foundations by incorporating:
- API endpoints and HTTP request/response handling
- Authentication and authorization flows
- Real-time communication features
- Integration between multiple components
- End-to-end workflows

This approach ensures tests are modular, can run in isolation, and don't assume specific technology choices beyond what's specified in the PRD.

For each chapter, provide:
- name: Chapter name
- description: Chapter description
- expectations: Detailed expectations (e.g., "Validate email uniqueness, return 201 on success, use JWT, enforce role defaults")
- order: Sequential number starting from 1
- tests: Array of test cases, each with:
- description: What the test validates (ensure descriptions are clear and testable with Vitest, focusing on expectations like schema enforcement, error throwing, or response formats)
- points: Number of points (typically 5-20 based on complexity)
- difficulty: One of "EASY", "MEDIUM", or "HARD"
- totalTests: Total number of tests in this chapter
- minPassThreshold: Minimum number of tests that must pass (typically 50-60% of totalTests)

Focus on functional, edge, and best-practice tests based on the PRD. Ensure tests are modular and can be executed in sequence, with early chapters enabling later ones.

Contest Name: ${name}
Contest Description: ${description}

Rules JSON:
${rulesJsonString}

Prd content: 
${prdText}

Output as JSON matching the schema.`;
};

export const buildContestContextPack = (params: {
    contestName: string;
    contestDescription?: string | null;
    prdText: string;
}) => {
    const { contestName, contestDescription, prdText } = params;

    // This is a deterministic “context pack” string we can reuse across batches.
    // It encodes the PRD plus the expected testkit + Vitest contract.
    return `
  You are an expert QA engineer generating automated tests for a fullstack coding contest.
  You will generate Vitest test files that will run on each participant's local machine.
  
  The project under test:
  - Is a TypeScript/Node project.
  - Uses standard Node APIs and libraries.
  - May expose HTTP APIs, database models, and other modules according to the PRD.
  
  You MUST follow these constraints:
  - Use ESM imports.
  - Use Vitest for testing: import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from "vitest".
  - Only import from:
	- "@devblitz/testkit" (a helper library provided by the platform)
	- standard Node built-ins that are explicitly allowed by the instructions
  - DO NOT import from "child_process" or run arbitrary shell commands directly.
  - DO NOT access the network except via helpers provided by "@devblitz/testkit".
  - Each test file MUST be self-contained and executable by Vitest.
  
  The "@devblitz/testkit" module provides (for now):
  - getProjectRoot(): Promise<string>
  - fileExists(path: string): Promise<boolean>
  - readText(path: string): Promise<string>
  - runCommand(cmd: string, args: string[], options?: { cwd?: string; timeoutMs?: number }): Promise<{ exitCode: number; stdout: string; stderr: string }>
  - httpRequest(options: { method: string; url: string; headers?: Record<string,string>; body?: any }): Promise<{ status: number; headers: Record<string,string>; body: any }>
  
  You MUST:
  - Use clear, deterministic, and idempotent tests.
  - Avoid flaky checks (time-based, randomness, external network).
  - Prefer checking for existence of files, exports, types, HTTP route behavior, and database side effects that can be reasonably derived from the PRD.
  
  Contest name: ${contestName}
  Contest description: ${contestDescription ?? "N/A"}
  
  Product Requirements Document (PRD):
  ${prdText}
  `;
};

export const generateChapterBatchTestsPrompt = (params: {
    contextPack: string;
    chapters: {
        chapterUuid: string;
        name: string;
        description: string;
        order: number;
        tests: {
            description: string;
            points: number;
            difficulty: "EASY" | "MEDIUM" | "HARD";
        }[];
    }[];
}) => {
    const { contextPack, chapters } = params;

    const chaptersJson = JSON.stringify(
        chapters.map((ch) => ({
            chapterUuid: ch.chapterUuid,
            name: ch.name,
            description: ch.description ?? "",
            order: ch.order,
            tests: ch.tests,
        })),
        null,
        2
    );

    return `
	${contextPack}

	Now you will generate Vitest test files for a BATCH of chapters from this contest.

For each chapter, you are given:
- chapterUuid: globally unique stable identifier for the chapter
- name: chapter name
- description: chapter description
- order: sequential chapter number
- tests: an array of test definitions with description, points, and difficulty

For EACH chapter in the batch you MUST output:
- chapterUuid: the same UUID you received
- fileContent: a COMPLETE Vitest test file as a TypeScript module (ESM)
  - Use "vitest" and "@devblitz/testkit" imports as described above.
  - Include a top-level describe() block named after the chapter.
  - Include one or more it() blocks corresponding to the provided tests[].

IMPORTANT:
- The test file MUST be valid TypeScript and ESM.
- The test file MUST NOT contain placeholders like "TODO" or comments saying "implement this".
- If some expected behavior is ambiguous, still make a REASONABLE assumption based on the PRD and document it as comments inside the test file.

Return strict JSON with the following shape:

{
  "chapters": [
    {
      "chapterUuid": "string",
      "fileContent": "string"
    },
    ...
  ]
}

Here is the chapter batch you need to generate tests for:
${chaptersJson}
`;
};

export const generateContestRulesPrompt = (
    prdText: string,
    name: string,
    description: string
) => {
    return `You are an AI rules extractor for a dev contest platform. Given this PRD, normalize it into a global rules file. Extract and structure:

- contestOverview: Include name, description, objective.
- techStack: List of technologies.
- userRoles: Array of {role, description}.
- coreRules: Bullet list of hard rules (e.g., no hidden test exposure).
- schemaExpectations: Array of models with fields {name, type, constraints}.
- responseFormats: JSON examples for success and error.
- statusCodes: Record of codes like 'UNAUTHORIZED': {code: 401, description: '...'} for unauthorized, forbidden, error, created, success, etc.
- errorMessageFormat: Description of error format (e.g., string code, no objects).
- apiEndpoints: Array of endpoints with method, path, description, request/response examples, roles.

Handle varying PRD formats by inferring sections logically. If missing, use reasonable defaults or note omissions.

Contest Name: ${name}
Contest Description: ${description}

PRD Content:
${prdText}

Output as JSON matching the schema.`;
};
