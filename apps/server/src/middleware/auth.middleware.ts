import type { NextFunction, Request, Response } from "express";
import { auth } from "@devblitz-v1/auth";


declare global {
	namespace Express {
		interface Request {
			user: {
				id: string;
				email: string;
				role: string;
			};
		}
	}
}

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
	console.log(`[authMiddleware] ${req.method} ${req.path}`);
	try {
		const session = await auth.api.getSession({
			headers: req.headers,
		});

		if (!session) {
			console.log("[authMiddleware] No session found");
			return res.status(401).json({ message: "Unauthorized" });
		}

		req.user = {
			id: session.user.id,
			email: session.user.email,
			role: session.user.role as string,
		};
		next();
	} catch (error) {
		console.error("Error getting session:", error);
		return res.status(500).json({ 
			success: false, 
			message: "Authentication error" 
		});
	}
}