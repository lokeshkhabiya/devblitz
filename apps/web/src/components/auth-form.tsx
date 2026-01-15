"use client";

import { useForm } from "@tanstack/react-form";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import z from "zod";

import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

import Loader from "./loader";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

type Role = "PARTICIPANT" | "ORGANIZER";
type Mode = "signin" | "signup";

interface AuthFormProps {
    role: Role;
    mode: Mode;
    onSwitchMode?: () => void;
}

export default function AuthForm({ role, mode, onSwitchMode }: AuthFormProps) {
    const router = useRouter();
    const { isPending } = authClient.useSession();
    const [loading, setLoading] = useState(false);

    const callbackPath = role === "ORGANIZER" ? "/org/dashboard" : "/dashboard";

    const getFullCallbackURL = () => {
        if (typeof window === "undefined") {
            return callbackPath;
        }
        return `${window.location.origin}${callbackPath}`;
    };

    const fullCallbackURL = getFullCallbackURL();
    const isSignUp = mode === "signup";

    const form = useForm({
        defaultValues: isSignUp
            ? {
                  email: "",
                  password: "",
                  name: "",
              }
            : {
                  email: "",
                  password: "",
              },
        onSubmit: async ({ value }) => {
            if (isSignUp) {
                await authClient.signUp.email(
                    {
                        email: value.email,
                        password: value.password,
                        name: (value as { name: string }).name,
                        callbackURL: fullCallbackURL,
                    },
                    {
                        onSuccess: () => {
                            router.push(callbackPath);
                            toast.success("Sign up successful");
                        },
                        onError: (error) => {
                            toast.error(
                                error.error.message || error.error.statusText
                            );
                        },
                    }
                );
            } else {
                await authClient.signIn.email(
                    {
                        email: value.email,
                        password: value.password,
                        callbackURL: fullCallbackURL,
                    },
                    {
                        onSuccess: () => {
                            router.push(callbackPath);
                            toast.success("Sign in successful");
                        },
                        onError: (error) => {
                            toast.error(
                                error.error.message || error.error.statusText
                            );
                        },
                    }
                );
            }
        },
        validators: {
            onSubmit: isSignUp
                ? z.object({
                      name: z
                          .string()
                          .min(2, "Name must be at least 2 characters"),
                      email: z.string().email("Invalid email address"),
                      password: z
                          .string()
                          .min(8, "Password must be at least 8 characters"),
                  })
                : z.object({
                      email: z.string().email("Invalid email address"),
                      password: z
                          .string()
                          .min(8, "Password must be at least 8 characters"),
                  }),
        },
    });

    const handleGoogleSignIn = async () => {
        setLoading(true);
        await authClient.signIn.social(
            {
                provider: "google",
                callbackURL: fullCallbackURL,
                additionalData: {
                    role: role,
                },
            },
            {
                onResponse: () => {
                    setLoading(false);
                },
            }
        );
    };

    if (isPending) {
        return <Loader />;
    }

    const title = isSignUp ? "Create Account" : "Welcome Back";
    const subtitle =
        role === "ORGANIZER" ? "Organizer Portal" : "Participant Portal";
    const switchText = isSignUp
        ? "Already have an account? Sign In"
        : "Need an account? Sign Up";

    return (
        <div className="mx-auto w-full mt-10 max-w-md p-6">
            <h1 className="mb-2 text-center text-3xl font-bold">{title}</h1>
            <p className="mb-6 text-center text-muted-foreground">{subtitle}</p>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    form.handleSubmit();
                }}
                className="space-y-4"
            >
                {isSignUp && (
                    <div>
                        <form.Field name="name">
                            {(field) => (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Name</Label>
                                    <Input
                                        id={field.name}
                                        name={field.name}
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) =>
                                            field.handleChange(e.target.value)
                                        }
                                    />
                                    {field.state.meta.errors.map(
                                        (error, index) => {
                                            const errorMessage =
                                                typeof error === "string"
                                                    ? error
                                                    : error
                                                    ? (
                                                          error as unknown as {
                                                              message?: string;
                                                          }
                                                      )?.message
                                                    : undefined;
                                            return (
                                                <p
                                                    key={index}
                                                    className="text-red-500 text-sm"
                                                >
                                                    {errorMessage ||
                                                        "Invalid input"}
                                                </p>
                                            );
                                        }
                                    )}
                                </div>
                            )}
                        </form.Field>
                    </div>
                )}

                <div>
                    <form.Field name="email">
                        {(field) => (
                            <div className="space-y-2">
                                <Label htmlFor={field.name}>Email</Label>
                                <Input
                                    id={field.name}
                                    name={field.name}
                                    type="email"
                                    value={field.state.value}
                                    onBlur={field.handleBlur}
                                    onChange={(e) =>
                                        field.handleChange(e.target.value)
                                    }
                                />
                                {field.state.meta.errors.map((error) => (
                                    <p
                                        key={error?.message}
                                        className="text-red-500 text-sm"
                                    >
                                        {error?.message}
                                    </p>
                                ))}
                            </div>
                        )}
                    </form.Field>
                </div>

                <div>
                    <form.Field name="password">
                        {(field) => (
                            <div className="space-y-2">
                                <Label htmlFor={field.name}>Password</Label>
                                <Input
                                    id={field.name}
                                    name={field.name}
                                    type="password"
                                    value={field.state.value}
                                    onBlur={field.handleBlur}
                                    onChange={(e) =>
                                        field.handleChange(e.target.value)
                                    }
                                />
                                {field.state.meta.errors.map((error) => (
                                    <p
                                        key={error?.message}
                                        className="text-red-500 text-sm"
                                    >
                                        {error?.message}
                                    </p>
                                ))}
                            </div>
                        )}
                    </form.Field>
                </div>

                <form.Subscribe>
                    {(state) => (
                        <Button
                            type="submit"
                            className="w-full"
                            disabled={!state.canSubmit || state.isSubmitting}
                        >
                            {state.isSubmitting
                                ? "Submitting..."
                                : isSignUp
                                ? "Sign Up"
                                : "Sign In"}
                        </Button>
                    )}
                </form.Subscribe>
            </form>

            <div className="my-4 flex items-center gap-2">
                <hr className="flex-1" />
                <span className="text-sm text-muted-foreground">Or</span>
                <hr className="flex-1" />
            </div>

            <Button
                variant="outline"
                className={cn("w-full gap-2")}
                disabled={loading}
                onClick={handleGoogleSignIn}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="1em"
                    height="1em"
                    viewBox="0 0 256 262"
                >
                    <path
                        fill="#4285F4"
                        d="M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622l38.755 30.023l2.685.268c24.659-22.774 38.875-56.282 38.875-96.027"
                    />
                    <path
                        fill="#34A853"
                        d="M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055c-34.523 0-63.824-22.773-74.269-54.25l-1.531.13l-40.298 31.187l-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1"
                    />
                    <path
                        fill="#FBBC05"
                        d="M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82c0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602z"
                    />
                    <path
                        fill="#EB4335"
                        d="M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0C79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251"
                    />
                </svg>
                {isSignUp ? "Sign up with Google" : "Sign in with Google"}
            </Button>

            {onSwitchMode && (
                <div className="mt-4 text-center">
                    <Button
                        variant="link"
                        onClick={onSwitchMode}
                        className="text-indigo-600 hover:text-indigo-800"
                    >
                        {switchText}
                    </Button>
                </div>
            )}
        </div>
    );
}
