import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { getAllCompany, getCompany, getCompanyById, getOnboardingStatus, registerCompany, setupCompanyProfile, updateCompany } from "../controllers/company.controller.js";
import { singleUpload } from "../middlewares/mutler.js";

const router = express.Router();
router.route("/allCompanies").get(getAllCompany);
router.route("/register").post(isAuthenticated,registerCompany);
router.route("/status").get(isAuthenticated, getOnboardingStatus);
router.route("/setup").post(isAuthenticated, singleUpload, setupCompanyProfile);
router.route("/get").get(isAuthenticated,getCompany);
router.route("/get/:id").get(isAuthenticated,getCompanyById);
router.route("/update/:id").put(isAuthenticated,singleUpload, updateCompany);

export default router;

