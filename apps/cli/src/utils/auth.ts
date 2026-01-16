import ConfigStore from "configstore";
import axios from "axios";

const config = new ConfigStore("devblitz", {
    token: null,
    sessionCookie: null,
    user: null,
    apiUrl: process.env.DEVBLITZ_API_URL || "http://localhost:8000",
});

export interface AuthCredentials {
    email: string;
    password: string;
}

export interface AuthResponse {
    user: {
        id: string;
        email: string;
        name: string;
        role: string;
    };
    session: {
        token: string;
    };
}

export async function login(
    credentials: AuthCredentials
): Promise<AuthResponse> {
    const apiUrl = config.get("apiUrl");

    try {
        const response = await axios.post(
            `${apiUrl}/api/auth/sign-in/email`,
            {
                email: credentials.email,
                password: credentials.password,
            },
            {
                withCredentials: true,
                headers: {
                    "Content-Type": "application/json",
                },
            }
        );

        const cookies = response.headers["set-cookie"] || [];
        const sessionCookie = cookies.find(
            (c: string) =>
                c.startsWith("better-auth.session_token") ||
                c.includes("better-auth.session_token")
        );

        if (sessionCookie) {
            const cookieValue = sessionCookie.split(";")[0];
            config.set("sessionCookie", cookieValue);
        }

        if (response.data?.user) {
            config.set("user", response.data.user);
        }

        if (response.data?.session?.token) {
            config.set("token", response.data.session.token);
        }

        return {
            user: response.data.user || {
                id: "",
                email: credentials.email,
                name: "",
                role: "PARTICIPANT",
            },
            session: {
                token: response.data?.session?.token || "",
            },
        };
    } catch (error: any) {
        if (error.response?.status === 401) {
            throw new Error("Invalid email or password");
        }
        if (error.response?.status === 400) {
            throw new Error(error.response.data?.message || "Invalid request");
        }
        throw new Error(
            error.response?.data?.message || error.message || "Login failed"
        );
    }
}

export function logout(): void {
    config.delete("token");
    config.delete("sessionCookie");
    config.delete("user");
}

export function getAuthToken(): string | null {
    return config.get("token") || null;
}

export function getSessionCookie(): string | null {
    return config.get("sessionCookie") || null;
}

export function getCurrentUser(): any {
    return config.get("user") || null;
}

export function isAuthenticated(): boolean {
    return !!(getAuthToken() || getSessionCookie());
}

export function setApiUrl(url: string): void {
    config.set("apiUrl", url);
}

export function getApiUrl(): string {
    return config.get("apiUrl");
}
