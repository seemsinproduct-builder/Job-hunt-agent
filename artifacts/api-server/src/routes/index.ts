import { Router, type IRouter } from "express";
import healthRouter from "./health";
import searchJobsRouter from "./jobs/search";
import fetchJdRouter from "./jobs/fetch-jd";
import scoreAtsRouter from "./ats/score";
import optimizeResumeRouter from "./ats/optimize";

const router: IRouter = Router();

router.use(healthRouter);
router.use(searchJobsRouter);
router.use(fetchJdRouter);
router.use(scoreAtsRouter);
router.use(optimizeResumeRouter);

export default router;
