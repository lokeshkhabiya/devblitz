import multer from "multer";
import type { Request, Response, NextFunction } from "express";

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const VALID_DOCUMENT_MIME_TYPES = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const VALID_DOCUMENT_EXTENSIONS = [".pdf", ".doc", ".docx"];

const storage = multer.memoryStorage();

const imageFileFilter: multer.Options["fileFilter"] = (_req: Request, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
        cb(null, true);
    } else {
        cb(null, false);
    }
};

const documentFileFilter: multer.Options["fileFilter"] = (_req: Request, file, cb) => {
    const fileExtension = file.originalname
        .toLowerCase()
        .substring(file.originalname.lastIndexOf("."));

    const isValidMimeType =
        file.mimetype && VALID_DOCUMENT_MIME_TYPES.includes(file.mimetype);
    const isValidExtension = VALID_DOCUMENT_EXTENSIONS.includes(fileExtension);

    if (isValidMimeType || isValidExtension) {
        cb(null, true);
    } else {
        cb(null, false);
    }
};

const upload = multer({
    storage,
    fileFilter: imageFileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE,
    },
});

const documentUpload = multer({
    storage,
    fileFilter: documentFileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE,
    },
});

const formatFileName = (originalName: string): string => {
    return originalName.replace(/\s+/g, "-");
};

const handleMulterError = (err: any, res: Response): boolean => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            res.status(400).json({
                success: false,
                message: "File size too large. Maximum size is 50MB.",
            });
            return true;
        }
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
            res.status(400).json({
                success: false,
                message: "File field name must be 'prd'. Please use 'prd' as the field name in your form-data.",
            });
            return true;
        }
        res.status(400).json({
            success: false,
            message: err.message || "File upload error",
        });
        return true;
    }
    if (err) {
        res.status(400).json({
            success: false,
            message: err.message || "File upload error",
        });
        return true;
    }
    return false;
};

export const handleDocumentUpload = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    documentUpload.single("prd")(req, res, (err: any) => {
        if (handleMulterError(err, res)) {
            return;
        }

        const isMultipartRequest = req.headers["content-type"]?.includes(
            "multipart/form-data"
        );
        if (!req.file && isMultipartRequest) {
            res.status(400).json({
                success: false,
                message:
                    "Invalid file type. Only PDF, DOC, and DOCX files are allowed. Make sure the file field name is 'prd'.",
            });
            return;
        }

        if (req.file) {
            req.file.originalname = formatFileName(req.file.originalname);
        }

        next();
    });
};

export { upload, documentUpload }; 