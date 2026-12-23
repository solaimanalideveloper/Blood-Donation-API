import { db } from "../../config/db.ts";
import type { IDonor } from "./donor.interface.ts";

export const donorsCollection = db.collection<IDonor>("donorProfiles");
