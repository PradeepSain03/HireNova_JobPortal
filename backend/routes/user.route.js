import express from "express";
import { deleteProfileResume, login, logout, register, searchProfileInterests, searchProfileSkills, updateProfile, uploadProfileResumes } from "../controllers/user.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { profileUpload, resumeUpload, singleUpload } from "../middlewares/mutler.js";
 
const router = express.Router();

router.route("/register").post(singleUpload,register);
router.route("/login").post(login);
router.route("/logout").get(logout);
router.route("/profile/update").post(isAuthenticated,profileUpload,updateProfile);
router.route("/profile/resumes").post(isAuthenticated, (req, res, next) => {
    resumeUpload(req, res, (error) => {
        if (!error) return next();

        let message = error.message || "Unable to upload resumes.";
        if (error.code === 'LIMIT_FILE_SIZE') message = "Each resume must be 5 MB or smaller.";
        if (error.code === 'LIMIT_FILE_COUNT') message = "You can upload up to 3 resumes at once.";
        if (error.code === 'LIMIT_UNEXPECTED_FILE') message = "Unexpected upload field. Please upload resumes only.";

        return res.status(400).json({ success: false, message });
    });
}, uploadProfileResumes);
router.route("/profile/resumes/:index").delete(isAuthenticated, deleteProfileResume);
router.route("/profile/interests/search").get(isAuthenticated,searchProfileInterests);
router.route("/profile/skills/search").get(isAuthenticated,searchProfileSkills);

export default router;

