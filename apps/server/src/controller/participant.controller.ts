import type { Request, Response } from "express";

const getParticipantStats = async (req: Request, res: Response) => {
    try {
        
    } catch (error) {
        console.log("Error while getting participant stats:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const getRecentSubmissions = async (req: Request, res: Response) => {
    try {
        
    } catch (error) {
        console.log("Error while getting recent submissions:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const getLeaderboardPreview = async (req: Request, res: Response) => {
    try {
        
    } catch (error) {
        console.log("Error while getting leaderboard preview:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

const getParticipantSubmissions = async (req: Request, res: Response) => {
    try {
        
    } catch (error) {
        console.log("Error while getting participant submissions:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

export const participantController = {
    getParticipantStats,
    getRecentSubmissions,
    getLeaderboardPreview,
    getParticipantSubmissions
}