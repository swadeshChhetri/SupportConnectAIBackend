import multer from "multer";
const storage = multer.memoryStorage(); // store in memory → upload to S3
export const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        const allowed = ["application/pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "text/plain"];
        if (!allowed.includes(file.mimetype)) {
            return cb(new Error("Only PDF, DOCX, or TXT files allowed"));
        }
        cb(null, true);
    },
});
