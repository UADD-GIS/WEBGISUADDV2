import { apiClient } from "./api";
import { API_ENDPOINTS } from "../constants/gisServices";

export async function fetchScadaWtpData(filters = {}) {
  const { data } = await apiClient.post(
    API_ENDPOINTS.SCADA_WTP_DATA,
    {
      intakeID: filters.intakeID ?? null,
      distCd: filters.distCd ?? null,
      ulbCd: filters.ulbCd ?? null
    },
    {
      headers: {
        accept: "*/*",
        "Content-Type": "application/json"
      }
    }
  );

  if (data?.statusCode === 200 && Array.isArray(data.data)) {
    return data.data;
  }
  throw new Error("SCADA API returned an invalid response");
}
