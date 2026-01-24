import type { NextFunction, Request, Response } from "express";

export const roleMiddleware = (roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        let userRole = (req.user as any)?.role;
        
        // Normalize legacy roles: DOCTOR -> PARTICIPANT
        if (userRole === "DOCTOR") {
            userRole = "PARTICIPANT";
        }
        
        if (!roles.includes(userRole)) {
            return res.status(403).json({ message: "Forbidden" });
        }
        next();
    };
};
