import express from "express";
import { login, logout, register, searchProfileInterests, searchProfileSkills, updateProfile } from "../controllers/user.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { profileUpload, singleUpload } from "../middlewares/mutler.js";
 
const router = express.Router();

router.route("/register").post(singleUpload,register);
router.route("/login").post(login);
router.route("/logout").get(logout);
router.route("/profile/update").post(isAuthenticated,profileUpload,updateProfile);
router.route("/profile/interests/search").get(isAuthenticated,searchProfileInterests);
router.route("/profile/skills/search").get(isAuthenticated,searchProfileSkills);

export default router;

