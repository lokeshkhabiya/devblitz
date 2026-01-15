import prisma from "@devblitz-v1/db";
import { env } from "@devblitz-v1/env/server";
import { betterAuth } from "better-auth";
import { getOAuthState } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),

    trustedOrigins: [env.CORS_ORIGIN],
    emailAndPassword: {
        enabled: true,
    },
    socialProviders: {
        google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
        },
    },
    user: {
        additionalFields: {
            role: {
                type: "string",
                required: false,
                defaultValue: "PARTICIPANT",
                input: false,
            },
        },
    },
    databaseHooks: {
        user: {
            create: {
                before: async (user, ctx) => {
                    let role = "PARTICIPANT";

                    if (ctx?.path === "/callback/:id") {
                        try {
                            const oauthState = (await getOAuthState()) as {
                                role?: string;
                                callbackURL?: string;
                            } | null;

                            if (oauthState?.role) {
                                role = oauthState.role;
                            } else if (oauthState?.callbackURL) {
                                const isOrgSignup =
                                    oauthState.callbackURL.includes("/org/");
                                role = isOrgSignup
                                    ? "ORGANIZER"
                                    : "PARTICIPANT";
                            }
                        } catch (error) {}
                    } else {
                        const callbackURL =
                            (ctx as any)?.body?.callbackURL || "";
                        const isOrgSignup = callbackURL.includes("/org/");
                        role = isOrgSignup ? "ORGANIZER" : "PARTICIPANT";
                    }

                    return {
                        data: {
                            ...user,
                            role,
                        },
                    };
                },
            },
        },
    },
    advanced: {
        defaultCookieAttributes: {
            sameSite: "none",
            secure: true,
            httpOnly: true,
        },
    },
    plugins: [],
});
