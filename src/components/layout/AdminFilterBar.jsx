import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import {
  resetFilters,
  setDistrict,
  setDistrictsList,
  setUlb,
  setUlbsList,
  setWard,
  setWardsList
} from "../../lib/redux/slices/filterSlice";
import { fetchDistricts, fetchUlbs, fetchWards } from "../../services/arcgis.service";
import SearchableSelect from "../common/SearchableSelect";

export default function AdminFilterBar({ className = "" }) {
  const dispatch = useAppDispatch();
  const { district, ulb, ward, districtsList, ulbsList, wardsList } = useAppSelector(
    (s) => s.filters
  );

  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingUlbs, setLoadingUlbs] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);
  const [districtError, setDistrictError] = useState("");
  const [ulbError, setUlbError] = useState("");
  const [wardError, setWardError] = useState("");

  const loadDistricts = useCallback(async () => {
    setLoadingDistricts(true);
    setDistrictError("");
    try {
      const list = await fetchDistricts();
      dispatch(setDistrictsList(list));
    } catch (err) {
      console.warn("Could not load districts:", err?.message || err);
      setDistrictError("Could not load districts");
    } finally {
      setLoadingDistricts(false);
    }
  }, [dispatch]);

  useEffect(() => {
    if (districtsList.length > 0) return;
    loadDistricts();
  }, [districtsList.length, loadDistricts]);

  const loadUlbsForDistrict = useCallback(
    async (distCode) => {
      if (!distCode) return;
      setLoadingUlbs(true);
      setUlbError("");
      try {
        const list = await fetchUlbs(distCode);
        dispatch(setUlbsList(list));
      } catch (err) {
        console.warn("Could not load ULBs:", err?.message || err);
        setUlbError("Could not load ULBs");
      } finally {
        setLoadingUlbs(false);
      }
    },
    [dispatch]
  );

  const loadWardsForUlb = useCallback(
    async (ulbCode) => {
      if (!ulbCode) return;
      setLoadingWards(true);
      setWardError("");
      try {
        const list = await fetchWards(ulbCode);
        dispatch(setWardsList(list));
      } catch (err) {
        console.warn("Could not load wards:", err?.message || err);
        setWardError("Could not load wards");
      } finally {
        setLoadingWards(false);
      }
    },
    [dispatch]
  );

  const handleDistrictChange = (value) => {
    setUlbError("");
    setWardError("");
    dispatch(setDistrict(value));
    if (value) {
      loadUlbsForDistrict(value);
    }
  };

  const handleUlbChange = (value) => {
    setWardError("");
    dispatch(setUlb(value));
    if (value) {
      loadWardsForUlb(value);
    }
  };

  const districtOptions = useMemo(
    () =>
      districtsList.map((d) => ({
        value: d.dist_cd,
        label: d.districtname,
        keywords: d.dist_cd
      })),
    [districtsList]
  );

  const ulbOptions = useMemo(
    () =>
      ulbsList.map((u) => ({
        value: u.ulb_cd,
        label: u.ulbname,
        keywords: u.ulb_cd
      })),
    [ulbsList]
  );

  const wardOptions = useMemo(
    () =>
      wardsList.map((w) => ({
        value: w.wardno,
        label: `${w.wardno}-${w.wardname}`,
        keywords: `${w.wardno} ${w.wardname}`
      })),
    [wardsList]
  );

  return (
    <section className={`admin-filter-bar ${className}`}>
      <div className="filter-title">
        <i className="fa-solid fa-sliders" /> Administrative Level Filters
      </div>

      <div className="filter-group">
        <div className="filter-label">
          <i className="fa-solid fa-map-location-dot" />
          <span>District</span>
          <SearchableSelect
            id="districtFilter"
            value={district}
            options={districtOptions}
            allOptionLabel="All Districts"
            searchPlaceholder="Search district..."
            loading={loadingDistricts}
            error={districtError}
            onRetry={loadDistricts}
            onChange={handleDistrictChange}
          />
        </div>
      </div>

      <div className="filter-group">
        <div className="filter-label">
          <i className="fa-solid fa-city" />
          <span>ULB</span>
          <SearchableSelect
            id="ulbFilter"
            value={ulb}
            options={ulbOptions}
            allOptionLabel="All ULBs"
            searchPlaceholder="Search ULB..."
            loading={loadingUlbs}
            disabled={!district}
            disabledMessage="Select a District first"
            error={ulbError}
            onRetry={() => loadUlbsForDistrict(district)}
            onChange={handleUlbChange}
          />
        </div>
      </div>

      <div className="filter-group">
        <div className="filter-label">
          <i className="fa-solid fa-vector-square" />
          <span>Ward</span>
          <SearchableSelect
            id="wardFilter"
            value={ward}
            options={wardOptions}
            allOptionLabel="All Wards"
            searchPlaceholder="Search ward no. or name..."
            loading={loadingWards}
            disabled={!ulb}
            disabledMessage="Select a ULB first"
            error={wardError}
            onRetry={() => loadWardsForUlb(ulb)}
            onChange={(val) => dispatch(setWard(val))}
          />
        </div>
      </div>

      <button
        id="resetFilterBtn"
        type="button"
        className="filter-reset"
        title="Reset filters"
        onClick={() => {
          setUlbError("");
          setWardError("");
          dispatch(resetFilters());
        }}
      >
        <i className="fa-solid fa-rotate-left" />
      </button>
    </section>
  );
}
