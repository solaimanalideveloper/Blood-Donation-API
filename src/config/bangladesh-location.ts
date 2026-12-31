import divisionsFile from "../data/bangladesh/divisions.json" with { type: "json" };
import districtsFile from "../data/bangladesh/districts.json" with { type: "json" };
import upazilasFile from "../data/bangladesh/upazilas.json" with { type: "json" };

type LocationRow = {
  id: string;
  name: string;
  bn_name?: string;
  division_id?: string;
  district_id?: string;
};

type GeocodeFile = Array<{ type?: string; data?: LocationRow[] }>;

function rowsFrom(file: unknown): LocationRow[] {
  const table = (file as GeocodeFile).find(
    (item) => item.type === "table" && item.data,
  );
  if (!table?.data) throw new Error("Invalid Bangladesh geocode file");
  return table.data;
}

const divisions = rowsFrom(divisionsFile);
const districts = rowsFrom(districtsFile);
const upazilas = rowsFrom(upazilasFile);

export function validateHospitalLocation(
  divisionId: string,
  districtId: string,
  upazilaId: string,
) {
  const division = divisions.find((item) => item.id === divisionId);
  const district = districts.find(
    (item) => item.id === districtId && item.division_id === divisionId,
  );
  const upazila = upazilas.find(
    (item) => item.id === upazilaId && item.district_id === districtId,
  );
  return Boolean(division && district && upazila);
}
