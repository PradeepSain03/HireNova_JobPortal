import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import {
    applyJob,
    cancelInterview,
    getApplicants,
    getAppliedJobs,
    getEmployerDashboard,
    getEmployerInterviews,
    getEmployerJobStatistics,
    getTalentBookmarks,
    markApplicationViewed,
    removeTalentBookmark,
    saveTalentBookmark,
    scheduleInterview,
    updateStatus,
} from "../controllers/application.controller.js";
 
const router = express.Router();

router.route("/apply/:id").get(isAuthenticated, applyJob).post(isAuthenticated, applyJob);
router.route("/get").get(isAuthenticated, getAppliedJobs);
router.route("/employer/dashboard").get(isAuthenticated, getEmployerDashboard);
router.route("/employer/job-statistics").get(isAuthenticated, getEmployerJobStatistics);
router.route("/employer/interviews").get(isAuthenticated, getEmployerInterviews);
router.route("/employer/bookmarks")
    .get(isAuthenticated, getTalentBookmarks)
    .post(isAuthenticated, saveTalentBookmark);
router.route("/employer/bookmarks/:id").delete(isAuthenticated, removeTalentBookmark);
router.route("/:id/applicants").get(isAuthenticated, getApplicants);
router.route("/status/:id/update").post(isAuthenticated, updateStatus);
router.route("/view/:id").post(isAuthenticated, markApplicationViewed);
router.route("/interview/:id/schedule").post(isAuthenticated, scheduleInterview);
router.route("/interview/:id/cancel").post(isAuthenticated, cancelInterview);
 

export default router;

