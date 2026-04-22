import express from "express";
import { rebuildVectors } from "../controllers/ingestController.js";

const router = express.Router();
router.post("/rebuild", rebuildVectors);
export default router;