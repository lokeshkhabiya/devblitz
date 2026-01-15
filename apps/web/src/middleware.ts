import { NextRequest, NextResponse } from "next/server";

async function getSession(request: NextRequest) {
    const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL;
    if (!serverUrl) {
        return null;
    }

    try {
        const response = await fetch(`${serverUrl}/api/auth/get-session`, {
            headers: {
                cookie: request.headers.get("cookie") || "",
            },
            cache: "no-store",
        });

        if (!response.ok) {
            return null;
        }

        const session = await response.json();
        return session;
    } catch (error) {
        return null;
    }
}

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    const isDashboardRoute =
        pathname === "/dashboard" || pathname.startsWith("/dashboard/");
    const isOrgDashboardRoute =
        pathname === "/org/dashboard" || pathname.startsWith("/org/dashboard/");
    const isAuthRoute =
        pathname === "/login" ||
        pathname === "/signup" ||
        pathname === "/org/login" ||
        pathname === "/org/signup";

    if (!isDashboardRoute && !isOrgDashboardRoute && !isAuthRoute) {
        return NextResponse.next();
    }

    const session = await getSession(request);
    const userRole = session?.user?.role as string | undefined;

    if (isDashboardRoute) {
        if (!session?.user) {
            return NextResponse.redirect(new URL("/login", request.url));
        }

        if (userRole === "ORGANIZER") {
            return NextResponse.redirect(
                new URL("/org/dashboard", request.url)
            );
        }

        if (userRole && userRole !== "PARTICIPANT" && userRole !== "ADMIN") {
            return NextResponse.redirect(new URL("/login", request.url));
        }
        return NextResponse.next();
    }

    if (isOrgDashboardRoute) {
        if (!session?.user) {
            return NextResponse.redirect(new URL("/org/login", request.url));
        }
        if (userRole === "PARTICIPANT") {
            return NextResponse.redirect(new URL("/dashboard", request.url));
        }

        if (userRole && userRole !== "ORGANIZER" && userRole !== "ADMIN") {
            return NextResponse.redirect(new URL("/org/login", request.url));
        }
        return NextResponse.next();
    }

    if (isAuthRoute && session?.user) {
        const isOrgAuth = pathname.startsWith("/org/");
        const redirectUrl =
            userRole === "ORGANIZER" || (isOrgAuth && !userRole)
                ? "/org/dashboard"
                : "/dashboard";
        return NextResponse.redirect(new URL(redirectUrl, request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/dashboard/:path*",
        "/org/dashboard/:path*",
        "/login",
        "/signup",
        "/org/login",
        "/org/signup",
    ],
};
