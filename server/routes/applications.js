import { Router } from "express";
import * as api from "../controllers/applications.js";
const router = Router();
router.get("/stats", api.stats);
router.route("/").get(api.list).post(api.save);
router
  .route("/:id")
  .all(api.load)
  .get(api.get)
  .put(api.save)
  .delete(api.remove);
export default router;
