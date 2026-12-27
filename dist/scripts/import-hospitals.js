import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { connectToMongoDB, db, disconnectFromMongoDB } from "../config/db.js";
import { ensureDatabaseIndexes } from "../config/indexes.js";
import { hospitalsCollection } from "../modules/hospital/hospital.model.js";
const SOURCE_COLLECTION = "bangladesh-hosptal";
function geocode(fileName) {
    const path = resolve(process.cwd(), "..", "Blood-Donation-WEB", "lib", "bangladesh-data", fileName);
    const json = JSON.parse(readFileSync(path, "utf8"));
    return json.find((item) => item.type === "table" && item.data)?.data ?? [];
}
function normalize(value) {
    return String(value ?? "")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^a-z0-9\u0980-\u09ff]+/gi, " ")
        .trim();
}
async function main() {
    const actual = process.argv.includes("--actual");
    const dryRun = !actual;
    if (process.argv.slice(2).some((argument) => !["--actual", "--dry-run"].includes(argument))) {
        throw new Error("Usage: npm run import:hospitals:dry  OR  npm run import:hospitals:actual");
    }
    await connectToMongoDB();
    const divisions = geocode("divisions.json");
    const districts = geocode("districts.json");
    const upazilas = geocode("upazilas.json");
    const archivedRows = await db
        .collection(SOURCE_COLLECTION)
        .find({}, { projection: { sourceRowIndex: 1, sourceData: 1 } })
        .sort({ sourceRowIndex: 1 })
        .toArray();
    if (archivedRows.length === 0) {
        throw new Error(`No archived source rows found in MongoDB collection "${SOURCE_COLLECTION}"`);
    }
    const sourceRecords = archivedRows.map((row) => row.sourceData);
    if (actual)
        await ensureDatabaseIndexes();
    let imported = 0;
    let matched = 0;
    let unmatched = 0;
    let duplicateDatabase = 0;
    let duplicateDataset = 0;
    let recordsWithoutId = 0;
    let recordsWithoutName = 0;
    const seenSourceIds = new Set();
    const seenLocations = new Set();
    const unmatchedSamples = [];
    const duplicateSamples = [];
    for (const record of sourceRecords) {
        const sourceRecordId = String(record.id ?? "");
        if (!sourceRecordId) {
            recordsWithoutId++;
            continue;
        }
        const districtName = normalize(record.district);
        const upazilaName = normalize(record.upazila);
        const district = districts.find((item) => normalize(item.name) === districtName ||
            normalize(item.bn_name) === districtName ||
            normalize(item.name).startsWith(districtName));
        const division = district ? divisions.find((item) => item.id === district.division_id) : undefined;
        const upazila = district
            ? upazilas.find((item) => item.district_id === district.id &&
                (normalize(item.name) === upazilaName ||
                    normalize(item.bn_name) === upazilaName ||
                    normalize(item.name).includes(upazilaName) ||
                    upazilaName.includes(normalize(item.name))))
            : undefined;
        const name = String(record.name ?? "").trim().replace(/\s+/g, " ");
        if (!name) {
            recordsWithoutName++;
            continue;
        }
        const matchedLocation = Boolean(division && district && upazila);
        if (matchedLocation)
            matched++;
        else {
            unmatched++;
            if (unmatchedSamples.length < 20) {
                unmatchedSamples.push({
                    sourceId: sourceRecordId,
                    name,
                    district: record.district,
                    upazila: record.upazila,
                });
            }
        }
        if (seenSourceIds.has(sourceRecordId)) {
            duplicateDataset++;
            if (duplicateSamples.length < 20) {
                duplicateSamples.push({ sourceId: sourceRecordId, name, reason: "source_dataset" });
            }
            continue;
        }
        seenSourceIds.add(sourceRecordId);
        const locationKey = matchedLocation
            ? `${division.id}:${district.id}:${upazila.id}:${normalize(name)}`
            : `unmatched:${normalize(record.district)}:${normalize(record.upazila)}:${normalize(name)}`;
        if (seenLocations.has(locationKey)) {
            duplicateDataset++;
            if (duplicateSamples.length < 20) {
                duplicateSamples.push({ sourceId: sourceRecordId, name, reason: "source_dataset" });
            }
            continue;
        }
        seenLocations.add(locationKey);
        const existing = await hospitalsCollection.findOne({
            $or: [{ sourceRecordId }, ...(matchedLocation
                    ? [{ upazilaId: upazila.id, nameNormalized: normalize(name) }]
                    : [])],
        });
        if (existing) {
            duplicateDatabase++;
            if (duplicateSamples.length < 20) {
                duplicateSamples.push({ sourceId: sourceRecordId, name, reason: "existing_database" });
            }
            continue;
        }
        const type = String(record.type ?? "Government");
        const hospitalType = type === "Private" ? "Private" :
            type === "Specialized" ? "Specialized" :
                type === "Medical College" ? "Medical College" : "Government";
        const now = new Date();
        const hospital = {
            name,
            ...(matchedLocation ? { nameNormalized: normalize(name) } : {}),
            nameBn: String(record.bn_name ?? ""),
            hospitalType,
            divisionId: division?.id ?? "",
            districtId: district?.id ?? "",
            ...(upazila ? { upazilaId: upazila.id } : {}),
            address: String(record.address ?? ""),
            phone: String(record.telephone ?? record.emergency_hotline ?? ""),
            email: "",
            website: String(record.website ?? ""),
            latitude: typeof record.latitude === "number" ? record.latitude : undefined,
            longitude: typeof record.longitude === "number" ? record.longitude : undefined,
            emergencyAvailable: Boolean(record.emergency_hotline),
            icuAvailable: Boolean(record.icu_available),
            ambulanceAvailable: Boolean(record.ambulance_available),
            description: String(record.category ?? ""),
            verificationStatus: "pending",
            source: "github_import",
            submittedBy: null,
            verifiedBy: null,
            sourceRecordId,
            sourceData: record,
            unmatchedLocation: !matchedLocation,
            status: "pending",
            createdBy: null,
            createdAt: now,
            updatedAt: now,
        };
        if (actual) {
            await hospitalsCollection.insertOne(hospital);
            imported++;
        }
    }
    const wouldImport = dryRun
        ? sourceRecords.length -
            recordsWithoutId -
            recordsWithoutName -
            duplicateDatabase -
            duplicateDataset
        : imported;
    console.log(JSON.stringify({
        mode: actual ? "ACTUAL_IMPORT" : "DRY_RUN",
        databaseWrites: actual,
        existingDataUpdated: false,
        existingDataDeleted: false,
        totalSourceRecords: sourceRecords.length,
        imported,
        wouldImport,
        matched,
        unmatched,
        duplicateDatabase,
        duplicateDataset,
        recordsWithoutId,
        recordsWithoutName,
        allNewRecordsVerificationStatus: "pending",
        unmatchedSamples,
        duplicateSamples,
    }, null, 2));
}
main()
    .catch((error) => {
    console.error(error);
    process.exitCode = 1;
})
    .finally(async () => {
    await disconnectFromMongoDB();
});
