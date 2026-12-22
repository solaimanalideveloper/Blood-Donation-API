import express, { type Express, type Request, type Response } from "express";
import { donationsRouter } from "./modules/donation/donation.routes.ts";
import { donorsRouter } from "./modules/donor/donor.routes.ts";

const app: Express = express();

app.use("/donation", donationsRouter);
app.use("/donor", donorsRouter);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World! for Blood Donation API");
});

export default app;
