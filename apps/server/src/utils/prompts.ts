export const generateContestChaptersPrompt = (
	rulesJsonString: string,
	prdText: string,
	name: string,
	description: string
) => {
	return `You are a QA agent for a fullstack dev contest platform. Given this extracted rules JSON from the PRD, generate a structured test plan divided into sequential chapters.

IMPORTANT: ALL tests must be HTTP endpoint tests. Do NOT create tests that:
- Check for specific file structures or folder organization
- Look for schema files, model declarations, or specific code patterns
- Use static file analysis (fileExists, readText) to verify implementation details
- Assume any particular file naming convention or directory structure

Each chapter should map to an API endpoint or group of related endpoints. Structure chapters in this order:

1. **Setup & Health Check**: Basic server connectivity, health endpoints
2. **Authentication Endpoints**: Signup, login, logout, token refresh
3. **Core CRUD Endpoints**: Main resource creation, reading, updating, deletion
4. **Business Logic Endpoints**: Domain-specific operations and workflows
5. **Advanced Features**: Real-time, integrations, complex queries

All validation (schema, data types, constraints) should be tested THROUGH the API responses, not by inspecting source files.

For each chapter, provide:
- name: Clear, concise chapter name (e.g., "User Signup & Authentication", "Contest Management API")
- description: A STRUCTURED object with a "blocks" array (not a plain string). Each block makes the description easy to read in the UI. Use these block types:
  * {"type": "heading", "level": 1|2|3, "text": "Section Title"} — for section titles (e.g. "Overview", "Endpoints", "Validation Rules")
  * {"type": "paragraph", "text": "..."} — for body paragraphs
  * {"type": "list", "items": ["item1", "item2", ...], "ordered": false} — bullet list; use "ordered": true for numbered steps
  * {"type": "code", "code": "example content", "language": "json"} — for code/schema examples (language optional: json, typescript, etc.)
  Build a logical flow: start with a short overview (heading + paragraph), then use headings to separate topics (e.g. "Endpoints", "Request/Response Format", "Validation Rules"), use lists for specifications and bullet points, and code blocks for examples. This description is the ONLY guidance participants see (test cases are hidden), so it must be thorough, scannable, and actionable.
- expectations: Internal detailed expectations used as the foundation for creating the description (e.g., "Validate email uniqueness via API response, return 201 on success, use JWT, enforce role defaults")
- order: Sequential number starting from 1
- tests: Array of test cases, each with:
- description: What the test validates via HTTP requests (ensure descriptions focus on API behavior: status codes, response formats, validation error messages, authentication requirements). Include comprehensive coverage: success paths, missing required fields returning proper errors, invalid formats, duplicates, boundary values, unauthorized/forbidden cases, not found errors, malformed requests, and any PRD-specific edge cases.
- points: Number of points (typically 5-20 based on complexity)
- difficulty: One of "EASY", "MEDIUM", or "HARD"
- totalTests: Total number of tests in this chapter
- minPassThreshold: Minimum number of tests that must pass (typically 50-60% of totalTests)

CRITICAL REMINDERS:
- ALL tests must use HTTP requests to localhost:3000 - NO static file analysis
- Participants will ONLY see the chapter name and description - they will NOT see test cases, expectations, or test descriptions
- The chapter description must be the STRUCTURED object with "blocks" array (heading, paragraph, list, code) — never a single long string
- Transform all expectations into participant-friendly, well-structured content (use headings, lists, and code blocks for clarity)
- Include specific technical requirements (response formats, status codes, validation rules) in the description blocks
- Test data validation through API error responses, NOT by checking source code

Focus on functional, edge, and best-practice tests based on the PRD. Ensure tests are modular and can be executed in sequence, with early chapters enabling later ones. Aim for 8-15 test cases per API chapter to cover positive, negative, and edge scenarios thoroughly.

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

	// This is a deterministic "context pack" string we can reuse across batches.
	// It encodes the PRD plus the expected testkit + Vitest contract.
	return `
You are an expert QA engineer generating automated tests for a fullstack coding contest.
You will generate Vitest test files that will run on each participant's local machine.

The project under test:
- Is a TypeScript/Node project.
- Uses standard Node APIs and libraries.
- Exposes HTTP APIs according to the PRD.
- The server runs on http://localhost:3000 (participant starts it via 'npm run start' or equivalent before running tests).

CRITICAL RULE - HTTP-ONLY TESTING:
ALL tests MUST verify behavior through HTTP requests to the running server.
DO NOT use static file analysis to verify implementation. Specifically:
- DO NOT use fileExists() or readText() to check for schema files, models, or code structure
- DO NOT look for specific file paths, folder structures, or naming conventions
- DO NOT check for database schema files, ORM configurations, or model definitions
- DO NOT make assumptions about how the participant organizes their code

Participants can implement the API using ANY folder structure, ANY framework, and ANY code organization.
The ONLY thing that matters is that the HTTP endpoints behave correctly.

You MUST follow these constraints:
- Use ESM imports.
- Use Vitest for testing: import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from "vitest".
- Only import from:
  - "@devblitz/testkit" (a helper library provided by the platform)
  - standard Node built-ins that are explicitly allowed by the instructions
- DO NOT import from "child_process" or run arbitrary shell commands directly.
- DO NOT access the network except via helpers provided by "@devblitz/testkit".
- Each test file MUST be self-contained and executable by Vitest.

The "@devblitz/testkit" module provides:
- httpRequest(options: { method: string; url: string; headers?: Record<string,string>; body?: any }): Promise<{ status: number; headers: Record<string,string>; body: any }>

Note: fileExists, readText, runCommand, and getProjectRoot are available but should NOT be used for verifying implementation details. Only use httpRequest for all tests.

You MUST:
- Use clear, deterministic, and idempotent tests.
- Avoid flaky checks (time-based, randomness, external network).
- Test ALL behavior through HTTP requests - schema validation, data constraints, business logic, everything.
- Use dynamic integration tests with httpRequest to simulate real HTTP calls.
- Define helper functions like an async request function wrapping httpRequest.
- Create validation helpers for success/error responses (e.g., expect exact keys: success, data, error; error as string; etc.).
- Use unique test data with timestamps (e.g., const testRunId = Date.now(); email: \`test\${testRunId}@example.com\`) to avoid conflicts.
- Store temporary IDs/tokens in variables for chaining requests within the file (e.g., signup then login).
- Cover all specified test descriptions with one 'it' per description, but ensure comprehensive assertions within each.

How to test data validation:
- Send invalid data to the API and verify the error response
- Example: To test email uniqueness, try creating two users with the same email and expect an error response
- Example: To test required fields, omit a field and verify the API returns a validation error
- Example: To test data types, send wrong types and verify the API rejects them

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
- description: comprehensive participant-facing description (this is what participants see - they do NOT see the test cases)
- order: sequential chapter number
- tests: an array of test definitions with description, points, and difficulty (HIDDEN from participants)

For EACH chapter in the batch you MUST output:
- chapterUuid: the same UUID you received
- fileContent: a COMPLETE Vitest test file as a TypeScript module (ESM)
- Use "vitest" and "@devblitz/testkit" imports as described above.
- Include a top-level describe() block named after the chapter.
- Include exactly one it() block per provided test in tests[], matching the description.

ALL tests MUST use httpRequest - NO static file analysis:
- Define BASE_URL = 'http://localhost:3000';
- Create a helper async function request(method, path, body?, headers?) wrapping httpRequest.
- Create helpers like validateSuccessResponse(body, expectedData?) and validateErrorResponse(body, expectedError) to assert exact response format.
- Use beforeAll/afterAll if needed for setup/cleanup.
- Chain requests as needed (e.g., signup to get user, login to get token, then test protected endpoint).
- Assert status codes, response formats, specific fields presence/absence (e.g., no password in response), error strings, etc.
- For edge cases, test individual missing fields, invalid inputs, auth failures, etc., as per descriptions.

Testing data validation through the API:
- To test required fields: Send request with missing field, expect error response with appropriate status code (400/422)
- To test unique constraints: Create resource twice with same unique value, expect error on second request
- To test data types: Send wrong type (string instead of number), expect validation error
- To test field formats (email, date): Send malformed data, expect validation error
- To test relationships: Reference non-existent ID, expect appropriate error

DO NOT:
- Use fileExists() or readText() to check for files
- Check for schema files, model files, or specific code patterns
- Make assumptions about folder structure or file naming
- Use runCommand() to inspect the codebase

IMPORTANT:
- The test file MUST be valid TypeScript and ESM.
- The test file MUST NOT contain placeholders like "TODO" or comments saying "implement this".
- If some expected behavior is ambiguous, still make a REASONABLE assumption based on the PRD and document it as comments inside the test file.
- Generate comprehensive assertions within each it() to fully validate the description.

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