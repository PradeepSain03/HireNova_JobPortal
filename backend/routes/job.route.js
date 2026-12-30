import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { closeJob, getAdminJobs, getAllJobs, getFilterSuggestions, getJobById, postJob, updateJob } from "../controllers/job.controller.js";

const router = express.Router();

router.route("/post").post(isAuthenticated, postJob);
router.route("/update/:id").put(isAuthenticated, updateJob);
router.route("/:id/close").patch(isAuthenticated, closeJob);
router.route("/get").get(getAllJobs);
router.route("/suggestions").get(getFilterSuggestions);
router.route("/getadminjobs").get(isAuthenticated, getAdminJobs);
router.route("/get/:id").get(getJobById);

export default router;

