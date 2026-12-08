import multer from "multer";
import path from "path";

const storage = multer.memoryStorage();

export const singleUpload = multer({storage}).single("file");
export const profileUpload = multer({storage}).fields([
    { name: "file", maxCount: 1 },
    { name: "profilePhoto", maxCount: 1 },
    { name: "resume", maxCount: 1 },
]);

export const MAX_RESUMES = 3;
export const MAX_RESUME_SIZE = 5 * 1024 * 1024;   // 5 MB per resume

const RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'];
const RESUME_MIME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const resumeFileFilter = (req, file, cb) => {
    const extension = path.extname(file.originalname || "").toLowerCase();
    const mimeType = (file.mimetype || "").toLowerCase();

    if (!RESUME_EXTENSIONS.includes(extension)) {
        return cb(new Error("Only PDF, DOC, and DOCX resume files are allowed."));
    }
    // Some clients omit MIME type; when present, require a matching safe type.
    if (mimeType && !RESUME_MIME_TYPES.includes(mimeType)) {
        return cb(new Error("Unsupported resume file type."));
    }

    return cb(null, true);
};

export const resumeUpload = multer({
    storage,
    fileFilter: resumeFileFilter,
    limits: {
        fileSize: MAX_RESUME_SIZE,
        files: MAX_RESUMES,
    },
}).array("resumes", MAX_RESUMES);