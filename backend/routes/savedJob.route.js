import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { getSavedJobs, removeSavedJob, saveJobForLater } from "../controllers/savedJob.controller.js";

const router = express.Router();

router.route("/").get(isAuthenticated, getSavedJobs);
router.route("/:jobId")
    .post(isAuthenticated, saveJobForLater)
    .delete(isAuthenticated, removeSavedJob);

export default router;
