import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
function readGeocodeFile(fileName) {
    const candidates = [
        resolve(process.cwd(), "..", "Blood-Donation-WEB", "lib", "bangladesh-data", fileName),
        resolve(process.cwd(), "Blood-Donation-WEB", "lib", "bangladesh-data", fileName),
        resolve(fileURLToPath(new URL("../../../Blood-Donation-WEB/lib/bangladesh-data/", import.meta.url)), fileName),
    ];
    for (const candidate of candidates) {
        try {
            const parsed = JSON.parse(readFileSync(candidate, "utf8"));
            const table = parsed.find((item) => "type" in item && item.type === "table" && item.data);
            if (table && "data" in table && table.data)
                return table.data;
        }
        catch {
            // Try the next supported monorepo/runtime location.
        }
    }
    throw new Error(`Bangladesh geocode file not found: ${fileName}`);
}
const divisions = readGeocodeFile("divisions.json");
const districts = readGeocodeFile("districts.json");
const upazilas = readGeocodeFile("upazilas.json");
export function validateHospitalLocation(divisionId, districtId, upazilaId) {
    const division = divisions.find((item) => item.id === divisionId);
    const district = districts.find((item) => item.id === districtId && item.division_id === divisionId);
    const upazila = upazilas.find((item) => item.id === upazilaId && item.district_id === districtId);
    return Boolean(division && district && upazila);
}
