"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  PH_TOTAL_LGUS,
  betterGovInfo,
  betterGovProjects,
  betterGovProvinceProjects,
  type BetterGovProject,
  type BetterGovProvinceProject,
} from "@/data/betterGov";
import { cn } from "@/lib/utils";

type MapLevel = "province" | "municipality" | "barangay";
type MapMode = "explore" | "spotlight" | "status";

interface GeoProperties {
  adm1_psgc?: number;
  adm2_psgc?: number;
  adm2_en?: string;
  adm3_psgc?: number;
  adm3_en?: string;
  adm4_psgc?: number;
  adm4_en?: string;
  geo_level?: string;
  area_km2?: number;
}

interface GeoGeometry {
  type: "Polygon" | "MultiPolygon";
  coordinates: number[][][] | number[][][][];
}

interface GeoFeature {
  type: "Feature";
  properties: GeoProperties;
  geometry: GeoGeometry;
}

interface GeoCollection {
  type: "FeatureCollection";
  features: GeoFeature[];
}

interface ProjectedFeature {
  id: string;
  name: string;
  psgc: string;
  areaKm2?: number;
  path: string;
  cx: number;
  cy: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  raw: GeoFeature;
}

const VIEW_W = 800;
const VIEW_H = 560;
const PAD = 28;

const LOCAL_BARANGAY_PSGCS = new Set(["105531000", "105547000"]);

function extractRings(geom: GeoGeometry): number[][][] {
  if (geom.type === "Polygon") {
    return geom.coordinates as number[][][];
  }
  const multi = geom.coordinates as number[][][][];
  return multi.flat();
}

function projectCollection(
  collection: GeoCollection,
  boundsCollection?: GeoCollection
): ProjectedFeature[] {
  if (!collection.features.length) return [];

  const boundsSource = boundsCollection ?? collection;

  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const feature of boundsSource.features) {
    for (const ring of extractRings(feature.geometry)) {
      for (const [lon, lat] of ring) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }
  }

  const midLat = (minLat + maxLat) / 2;
  const cosLat = Math.cos((midLat * Math.PI) / 180) || 1;
  const lonSpan = (maxLon - minLon) * cosLat || 0.001;
  const latSpan = maxLat - minLat || 0.001;

  const availW = VIEW_W - PAD * 2;
  const availH = VIEW_H - PAD * 2;
  const scale = Math.min(availW / lonSpan, availH / latSpan);

  const drawnW = lonSpan * scale;
  const drawnH = latSpan * scale;
  const offsetX = (VIEW_W - drawnW) / 2;
  const offsetY = (VIEW_H - drawnH) / 2;

  const toXY = (lon: number, lat: number): [number, number] => {
    const x = offsetX + (lon - minLon) * cosLat * scale;
    const y = offsetY + (maxLat - lat) * scale;
    return [x, y];
  };

  return collection.features.map((feature, idx) => {
    const props = feature.properties || {};
    const psgc = String(
      props.adm4_psgc ?? props.adm3_psgc ?? props.adm2_psgc ?? idx
    );
    const name =
      props.adm4_en ?? props.adm3_en ?? props.adm2_en ?? `Area ${idx + 1}`;

    const polygons =
      feature.geometry.type === "Polygon"
        ? [feature.geometry.coordinates as number[][][]]
        : (feature.geometry.coordinates as number[][][][]);

    const pathParts: string[] = [];
    let bestRingArea = -1;
    let cx = VIEW_W / 2;
    let cy = VIEW_H / 2;
    let fMinX = Infinity;
    let fMaxX = -Infinity;
    let fMinY = Infinity;
    let fMaxY = -Infinity;

    for (const poly of polygons) {
      for (const ring of poly) {
        if (!ring.length) continue;
        let rMinX = Infinity;
        let rMaxX = -Infinity;
        let rMinY = Infinity;
        let rMaxY = -Infinity;
        let sumX = 0;
        let sumY = 0;

        const cmds = ring.map(([lon, lat], pIdx) => {
          const [x, y] = toXY(lon, lat);
          if (x < rMinX) rMinX = x;
          if (x > rMaxX) rMaxX = x;
          if (y < rMinY) rMinY = y;
          if (y > rMaxY) rMaxY = y;
          if (x < fMinX) fMinX = x;
          if (x > fMaxX) fMaxX = x;
          if (y < fMinY) fMinY = y;
          if (y > fMaxY) fMaxY = y;
          sumX += x;
          sumY += y;
          return `${pIdx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
        });

        pathParts.push(`${cmds.join(" ")} Z`);
        const bboxArea = (rMaxX - rMinX) * (rMaxY - rMinY);
        if (bboxArea > bestRingArea) {
          bestRingArea = bboxArea;
          cx = sumX / ring.length;
          cy = sumY / ring.length;
        }
      }
    }

    return {
      id: `${psgc}-${idx}`,
      name,
      psgc,
      areaKm2: props.area_km2,
      path: pathParts.join(" "),
      cx,
      cy,
      minX: fMinX,
      minY: fMinY,
      maxX: fMaxX,
      maxY: fMaxY,
      raw: feature,
    };
  });
}

export default function BetterGovMap() {
  const [level, setLevel] = useState<MapLevel>("province");
  const [provinceGeo, setProvinceGeo] = useState<GeoCollection | null>(null);
  const [municipalityGeoCache, setMunicipalityGeoCache] = useState<
    Record<string, GeoCollection>
  >({});
  const [barangayGeoCache, setBarangayGeoCache] = useState<
    Record<string, GeoCollection>
  >({});
  const [loadingGeo, setLoadingGeo] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [selectedProvincePsgc, setSelectedProvincePsgc] = useState<string>(
    betterGovInfo.provincePsgc
  );
  const [selectedProvinceName, setSelectedProvinceName] = useState<string>(
    betterGovInfo.province
  );
  const [selectedMunicipalityPsgc, setSelectedMunicipalityPsgc] =
    useState<string>("105531000"); // Default highlight: Rosales
  const [selectedMunicipalityName, setSelectedMunicipalityName] =
    useState<string>("Rosales");
  const [selectedBarangayPsgc, setSelectedBarangayPsgc] = useState<
    string | null
  >(null);
  const [hoveredFeature, setHoveredFeature] =
    useState<ProjectedFeature | null>(null);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(
    null
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "Active" | "Work in Progress"
  >("all");
  const [mapMode, setMapMode] = useState<MapMode>("explore");
  const [barangayQuery, setBarangayQuery] = useState("");
  const [lguQuery, setLguQuery] = useState("");
  const [lguMenuOpen, setLguMenuOpen] = useState(false);
  const lguBoxRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Zoom & Pan state via SVG viewBox
  const [viewBox, setViewBox] = useState({
    x: 0,
    y: 0,
    w: VIEW_W,
    h: VIEW_H,
  });
  const [isDragging, setIsDragging] = useState(false);
  const mapBoxRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    startVbX: number;
    startVbY: number;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startVbX: 0,
    startVbY: 0,
  });

  const zoom = VIEW_W / viewBox.w;

  const clampViewBox = useCallback(
    (x: number, y: number, w: number) => {
      const clampedW = Math.min(VIEW_W, Math.max(VIEW_W / 12, w));
      const clampedH = (clampedW / VIEW_W) * VIEW_H;
      const maxX = Math.max(0, VIEW_W - clampedW);
      const maxY = Math.max(0, VIEW_H - clampedH);
      return {
        x: Math.min(maxX, Math.max(0, x)),
        y: Math.min(maxY, Math.max(0, y)),
        w: clampedW,
        h: clampedH,
      };
    },
    []
  );

  const animateViewBoxTo = useCallback(
    (target: { x: number; y: number; w: number; h: number }, duration = 360) => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
      setViewBox((start) => {
        const startTime = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - startTime) / duration);
          const ease = 1 - Math.pow(1 - t, 3);
          const next = {
            x: start.x + (target.x - start.x) * ease,
            y: start.y + (target.y - start.y) * ease,
            w: start.w + (target.w - start.w) * ease,
            h: start.h + (target.h - start.h) * ease,
          };
          setViewBox(next);
          if (t < 1) {
            animFrameRef.current = requestAnimationFrame(step);
          } else {
            animFrameRef.current = null;
          }
        };
        animFrameRef.current = requestAnimationFrame(step);
        return start;
      });
    },
    []
  );

  const resetZoom = useCallback(() => {
    animateViewBoxTo({ x: 0, y: 0, w: VIEW_W, h: VIEW_H }, 280);
  }, [animateViewBoxTo]);

  const zoomBy = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      setViewBox((prev) => {
        const nextW = Math.min(VIEW_W, Math.max(VIEW_W / 12, prev.w / factor));
        const nextH = (nextW / VIEW_W) * VIEW_H;

        let anchorRatioX = 0.5;
        let anchorRatioY = 0.5;
        if (
          clientX !== undefined &&
          clientY !== undefined &&
          mapBoxRef.current
        ) {
          const rect = mapBoxRef.current.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            anchorRatioX = Math.min(
              1,
              Math.max(0, (clientX - rect.left) / rect.width)
            );
            anchorRatioY = Math.min(
              1,
              Math.max(0, (clientY - rect.top) / rect.height)
            );
          }
        }

        const anchorX = prev.x + anchorRatioX * prev.w;
        const anchorY = prev.y + anchorRatioY * prev.h;
        const nextX = anchorX - anchorRatioX * nextW;
        const nextY = anchorY - anchorRatioY * nextH;
        return clampViewBox(nextX, nextY, nextW);
      });
    },
    [clampViewBox]
  );

  // Non-passive wheel zoom centered on cursor
  useEffect(() => {
    const el = mapBoxRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.25 : 0.8;
      zoomBy(factor, e.clientX, e.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  // Keyboard shortcuts: + / - zoom, 0 reset, Escape up a level
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomBy(1.35);
      } else if (e.key === "-") {
        e.preventDefault();
        zoomBy(0.75);
      } else if (e.key === "0") {
        e.preventDefault();
        resetZoom();
      } else if (e.key === "Escape" && level !== "province") {
        setHoveredFeature(null);
        setLevel((prev) => (prev === "barangay" ? "municipality" : "province"));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomBy, resetZoom, level]);

  // Cancel any in-flight camera animation on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  // Reset zoom and clear transient geo errors when switching map levels
  useEffect(() => {
    resetZoom();
    setGeoError(null);
  }, [level, selectedProvincePsgc, selectedMunicipalityPsgc, resetZoom]);

  // Close searchable LGU combobox on outside click or Escape
  useEffect(() => {
    if (!lguMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (lguBoxRef.current && !lguBoxRef.current.contains(e.target as Node)) {
        setLguMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLguMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [lguMenuOpen]);

  const contributionsByMuniPsgc = useMemo(() => {
    const map = new Map<string, BetterGovProject>();
    for (const proj of betterGovProjects) {
      map.set(proj.municipalityPsgc, proj);
    }
    return map;
  }, []);

  const contributionsByProvPsgc = useMemo(() => {
    const map = new Map<string, BetterGovProvinceProject>();
    for (const proj of betterGovProvinceProjects) {
      map.set(proj.provincePsgc, proj);
    }
    return map;
  }, []);

  // Load whole-Philippines provinces, Pangasinan municipalities, & Tarlac municipalities on mount
  useEffect(() => {
    let cancelled = false;
    async function loadBase() {
      try {
        const [provRes, pangRes, tarlacRes] = await Promise.all([
          fetch("/geo/philippines-provinces.json"),
          fetch("/geo/pangasinan-municipalities.json"),
          fetch("/geo/tarlac-municipalities.json"),
        ]);
        if (!provRes.ok || !pangRes.ok || !tarlacRes.ok) {
          throw new Error("Failed to load base boundary maps.");
        }
        const [provJson, pangJson, tarlacJson] = (await Promise.all([
          provRes.json(),
          pangRes.json(),
          tarlacRes.json(),
        ])) as [GeoCollection, GeoCollection, GeoCollection];

        if (!cancelled) {
          setProvinceGeo(provJson);
          setMunicipalityGeoCache((prev) => ({
            ...prev,
            [betterGovInfo.provincePsgc]: pangJson,
            "306900000": tarlacJson,
          }));
        }
      } catch (err) {
        if (!cancelled) {
          setGeoError(
            err instanceof Error ? err.message : "Failed to load map boundaries."
          );
        }
      }
    }
    loadBase();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load municipalities for any non-Pangasinan province on demand
  useEffect(() => {
    if (level !== "municipality" || !selectedProvincePsgc) return;
    if (municipalityGeoCache[selectedProvincePsgc]) return;

    let cancelled = false;
    async function loadMunicipalities() {
      setLoadingGeo(true);
      setGeoError(null);
      try {
        const url = `https://raw.githubusercontent.com/faeldon/philippines-json-maps/master/latest/geojson/provdists/medres/municities-provdist-${selectedProvincePsgc}.0.01.json`;
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(
            `Could not load municipality boundaries for ${selectedProvinceName}.`
          );
        }
        const json = (await res.json()) as GeoCollection;
        if (!cancelled) {
          setMunicipalityGeoCache((prev) => ({
            ...prev,
            [selectedProvincePsgc]: json,
          }));
        }
      } catch (err) {
        if (!cancelled) {
          setGeoError(
            err instanceof Error
              ? err.message
              : "Failed to load municipality boundaries."
          );
        }
      } finally {
        if (!cancelled) setLoadingGeo(false);
      }
    }
    loadMunicipalities();
    return () => {
      cancelled = true;
    };
  }, [
    level,
    selectedProvincePsgc,
    selectedProvinceName,
    municipalityGeoCache,
  ]);

  // Load barangays for the selected municipality when entering barangay level
  useEffect(() => {
    if (level !== "barangay" || !selectedMunicipalityPsgc) return;
    if (barangayGeoCache[selectedMunicipalityPsgc]) return;

    let cancelled = false;
    async function loadBarangays() {
      setLoadingGeo(true);
      setGeoError(null);
      try {
        const url = LOCAL_BARANGAY_PSGCS.has(selectedMunicipalityPsgc)
          ? `/geo/barangays-${selectedMunicipalityPsgc}.json`
          : `https://raw.githubusercontent.com/faeldon/philippines-json-maps/master/latest/geojson/municities/medres/bgysubmuns-municity-${selectedMunicipalityPsgc}.0.01.json`;

        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(
            `Could not load barangay boundaries for ${selectedMunicipalityName}.`
          );
        }
        const json = (await res.json()) as GeoCollection;
        if (!cancelled) {
          setBarangayGeoCache((prev) => ({
            ...prev,
            [selectedMunicipalityPsgc]: json,
          }));
        }
      } catch (err) {
        if (!cancelled) {
          setGeoError(
            err instanceof Error
              ? err.message
              : "Failed to load barangay boundaries."
          );
        }
      } finally {
        if (!cancelled) setLoadingGeo(false);
      }
    }
    loadBarangays();
    return () => {
      cancelled = true;
    };
  }, [
    level,
    selectedMunicipalityPsgc,
    selectedMunicipalityName,
    barangayGeoCache,
  ]);

  const activeCollection: GeoCollection | null = useMemo(() => {
    if (level === "province") return provinceGeo;
    if (level === "municipality") {
      return municipalityGeoCache[selectedProvincePsgc] ?? null;
    }
    return barangayGeoCache[selectedMunicipalityPsgc] ?? null;
  }, [
    level,
    provinceGeo,
    municipalityGeoCache,
    selectedProvincePsgc,
    barangayGeoCache,
    selectedMunicipalityPsgc,
  ]);

  const projected = useMemo(
    () => (activeCollection ? projectCollection(activeCollection) : []),
    [activeCollection]
  );

  // On the national province map, project ONLY the contributed municipalities
  // (Rosales & Villasis) into Pangasinan so the whole province isn't shaded.
  const provinceOverlayMunis = useMemo(() => {
    if (level !== "province" || !provinceGeo) return [];
    const pangasinanMunis = municipalityGeoCache[betterGovInfo.provincePsgc];
    if (!pangasinanMunis) return [];
    const contributedFeatures = pangasinanMunis.features.filter((f) => {
      const proj = contributionsByMuniPsgc.get(
        String(f.properties?.adm3_psgc ?? "")
      );
      if (!proj) return false;
      return statusFilter === "all" || proj.status === statusFilter;
    });
    if (!contributedFeatures.length) return [];
    return projectCollection(
      { type: "FeatureCollection", features: contributedFeatures },
      provinceGeo
    );
  }, [
    level,
    provinceGeo,
    municipalityGeoCache,
    contributionsByMuniPsgc,
    statusFilter,
  ]);

  const activeProject = contributionsByMuniPsgc.get(selectedMunicipalityPsgc);
  const activeProvinceProject =
    contributionsByProvPsgc.get(selectedProvincePsgc);

  const barangayList = useMemo(() => {
    if (level !== "barangay") return [];
    const q = barangayQuery.trim().toLowerCase();
    return projected
      .filter((f) => !q || f.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [level, projected, barangayQuery]);

  const selectedBarangay = useMemo(
    () => projected.find((f) => f.psgc === selectedBarangayPsgc) ?? null,
    [projected, selectedBarangayPsgc]
  );

  // Live contribution coverage percentage for the current map level
  const coverageStats = useMemo(() => {
    const total = projected.length;
    if (level === "province") {
      const denom = total || 82;
      const provinceSet = new Set<string>();
      for (const p of betterGovProvinceProjects) {
        if (statusFilter === "all" || p.status === statusFilter) {
          provinceSet.add(p.provincePsgc);
        }
      }
      for (const m of betterGovProjects) {
        if (statusFilter === "all" || m.status === statusFilter) {
          provinceSet.add(m.provincePsgc);
        }
      }
      const contributed = provinceSet.size;
      const percent = denom > 0 ? (contributed / denom) * 100 : 0;

      // National municipalities & cities POV (out of 1,642 PH LGUs)
      const phLgusContributed =
        betterGovProvinceProjects
          .filter((p) => statusFilter === "all" || p.status === statusFilter)
          .reduce((sum, p) => sum + p.municipalityCount, 0) +
        betterGovProjects.filter(
          (m) => statusFilter === "all" || m.status === statusFilter
        ).length;
      const phLgusPercent = (phLgusContributed / PH_TOTAL_LGUS) * 100;

      return {
        label: "Philippines Provincial Presence",
        contributed,
        total: denom,
        unit: "provinces",
        percent,
        nationalLgus: {
          contributed: phLgusContributed,
          total: PH_TOTAL_LGUS,
          percent: phLgusPercent,
        },
      };
    }

    if (level === "municipality") {
      const denom = total || 1;
      let contributed = 0;
      if (
        activeProvinceProject &&
        (statusFilter === "all" ||
          activeProvinceProject.status === statusFilter)
      ) {
        contributed = total || activeProvinceProject.municipalityCount;
      } else {
        for (const f of projected) {
          const m = contributionsByMuniPsgc.get(f.psgc);
          if (m && (statusFilter === "all" || m.status === statusFilter)) {
            contributed += 1;
          }
        }
      }
      const percent = denom > 0 ? (contributed / denom) * 100 : 0;
      return {
        label: `${selectedProvinceName} LGU Coverage`,
        contributed,
        total: denom,
        unit: "LGUs",
        percent,
      };
    }

    const denom = total || 1;
    const isCovered =
      (Boolean(activeProject) &&
        (statusFilter === "all" || activeProject?.status === statusFilter)) ||
      (Boolean(activeProvinceProject) &&
        (statusFilter === "all" ||
          activeProvinceProject?.status === statusFilter));
    const contributed = isCovered ? denom : 0;
    const percent = denom > 0 ? (contributed / denom) * 100 : 0;
    return {
      label: `${selectedMunicipalityName || selectedProvinceName} Barangay Coverage`,
      contributed,
      total: denom,
      unit: "barangays",
      percent,
    };
  }, [
    level,
    projected,
    statusFilter,
    activeProvinceProject,
    activeProject,
    contributionsByMuniPsgc,
    selectedProvinceName,
    selectedMunicipalityName,
  ]);

  // Scalable province-level chapters (stays compact even with 18+ municipalities)
  const provinceChapters = useMemo(() => {
    const map = new Map<
      string,
      { psgc: string; name: string; badge: string; isFullProvince: boolean }
    >();
    for (const p of betterGovProvinceProjects) {
      map.set(p.provincePsgc, {
        psgc: p.provincePsgc,
        name: p.province,
        badge: `${p.municipalityCount} LGUs`,
        isFullProvince: true,
      });
    }
    for (const m of betterGovProjects) {
      if (!map.has(m.provincePsgc)) {
        const count = betterGovProjects.filter(
          (x) => x.provincePsgc === m.provincePsgc
        ).length;
        map.set(m.provincePsgc, {
          psgc: m.provincePsgc,
          name: m.province,
          badge: `${count} LGUs`,
          isFullProvince: false,
        });
      }
    }
    return Array.from(map.values());
  }, []);

  // Searchable LGU directory across all contributed provinces & municipalities
  const searchableLgus = useMemo(() => {
    type LguOption = {
      key: string;
      label: string;
      sublabel: string;
      status: string;
      provincePsgc: string;
      provinceName: string;
      municipalityPsgc?: string;
      municipalityName?: string;
    };
    const items: LguOption[] = [];

    for (const p of betterGovProvinceProjects) {
      items.push({
        key: `prov-${p.provincePsgc}`,
        label: p.name,
        sublabel: `${p.province} · Province-wide (${p.municipalityCount} LGUs)`,
        status: p.status,
        provincePsgc: p.provincePsgc,
        provinceName: p.province,
      });
    }

    for (const m of betterGovProjects) {
      items.push({
        key: `proj-${m.municipalityPsgc}`,
        label: m.name,
        sublabel: `${m.municipality}, ${m.province} · ${m.barangayCount} Barangays`,
        status: m.status,
        provincePsgc: m.provincePsgc,
        provinceName: m.province,
        municipalityPsgc: m.municipalityPsgc,
        municipalityName: m.municipality,
      });
    }

    const q = lguQuery.trim().toLowerCase();
    return items
      .filter((item) => {
        if (statusFilter !== "all" && item.status !== statusFilter) {
          return false;
        }
        return (
          !q ||
          item.label.toLowerCase().includes(q) ||
          item.sublabel.toLowerCase().includes(q) ||
          item.status.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [lguQuery, statusFilter]);

  const focusContributions = useCallback(() => {
    const targets: ProjectedFeature[] = [];
    if (level === "province") {
      for (const f of projected) {
        const provProj = contributionsByProvPsgc.get(f.psgc);
        if (
          provProj &&
          (statusFilter === "all" || provProj.status === statusFilter)
        ) {
          targets.push(f);
        }
      }
      for (const m of provinceOverlayMunis) {
        const muniProj = contributionsByMuniPsgc.get(m.psgc);
        if (
          muniProj &&
          (statusFilter === "all" || muniProj.status === statusFilter)
        ) {
          targets.push(m);
        }
      }
    } else if (level === "municipality") {
      for (const f of projected) {
        const muniProj = contributionsByMuniPsgc.get(f.psgc);
        if (
          muniProj &&
          (statusFilter === "all" || muniProj.status === statusFilter)
        ) {
          targets.push(f);
        }
      }
    }

    if (!targets.length) {
      resetZoom();
      return;
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const t of targets) {
      if (t.minX < minX) minX = t.minX;
      if (t.maxX > maxX) maxX = t.maxX;
      if (t.minY < minY) minY = t.minY;
      if (t.maxY > maxY) maxY = t.maxY;
    }

    const padX = Math.max(26, (maxX - minX) * 0.45);
    const padY = Math.max(26, (maxY - minY) * 0.45);
    const boxW = maxX - minX + padX * 2;
    const boxH = maxY - minY + padY * 2;
    const aspect = VIEW_W / VIEW_H;
    const finalW = Math.max(boxW, boxH * aspect);
    const finalH = finalW / aspect;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const clamped = clampViewBox(cx - finalW / 2, cy - finalH / 2, finalW);
    animateViewBoxTo(clamped, 380);
  }, [
    level,
    projected,
    provinceOverlayMunis,
    contributionsByProvPsgc,
    contributionsByMuniPsgc,
    statusFilter,
    clampViewBox,
    animateViewBoxTo,
    resetZoom,
  ]);

  function drillIntoProvince(psgc: string, name: string) {
    setSelectedProvincePsgc(psgc);
    setSelectedProvinceName(name);
    if (psgc === betterGovInfo.provincePsgc) {
      if (!selectedMunicipalityPsgc.startsWith("1055")) {
        setSelectedMunicipalityPsgc("105531000");
        setSelectedMunicipalityName("Rosales");
      }
    } else if (!selectedMunicipalityPsgc.startsWith(psgc.slice(0, 4))) {
      setSelectedMunicipalityPsgc("");
      setSelectedMunicipalityName("");
    }
    setSelectedBarangayPsgc(null);
    setHoveredFeature(null);
    setLevel("municipality");
  }

  function drillIntoMunicipality(psgc: string, name: string) {
    setSelectedMunicipalityPsgc(psgc);
    setSelectedMunicipalityName(name);
    setSelectedBarangayPsgc(null);
    setBarangayQuery("");
    setHoveredFeature(null);
    setLevel("barangay");
  }

  function handleFeatureClick(feature: ProjectedFeature) {
    if (dragRef.current.moved) return;
    if (level === "province") {
      if (selectedProvincePsgc === feature.psgc) {
        drillIntoProvince(feature.psgc, feature.name);
      } else {
        setSelectedProvincePsgc(feature.psgc);
        setSelectedProvinceName(feature.name);
        if (feature.psgc === betterGovInfo.provincePsgc) {
          if (!selectedMunicipalityPsgc.startsWith("1055")) {
            setSelectedMunicipalityPsgc("105531000");
            setSelectedMunicipalityName("Rosales");
          }
        } else if (!selectedMunicipalityPsgc.startsWith(feature.psgc.slice(0, 4))) {
          setSelectedMunicipalityPsgc("");
          setSelectedMunicipalityName("");
        }
      }
      return;
    }

    if (level === "municipality") {
      if (selectedMunicipalityPsgc === feature.psgc) {
        drillIntoMunicipality(feature.psgc, feature.name);
      } else {
        setSelectedMunicipalityPsgc(feature.psgc);
        setSelectedMunicipalityName(feature.name);
        setSelectedBarangayPsgc(null);
      }
      return;
    }

    setSelectedBarangayPsgc(feature.psgc);
  }

  return (
    <section
      aria-label="BetterGov Interactive Civic Map"
      className="border border-rule-strong bg-[var(--exhibit-mat)]"
    >
      {/* Top Toolbar: Stacked two-row layout for breathing room */}
      <div className="border-b border-rule bg-background/60 divide-y divide-rule">
        {/* Row 1: Administrative Level Breadcrumbs + Status Filter */}
        <div className="px-4 py-3 md:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3 font-mono text-xs">
          <div
            role="tablist"
            aria-label="Map administrative level"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-[11px] uppercase tracking-wider text-slate-500 mr-1">
              Level:
            </span>
            <button
              type="button"
              role="tab"
              aria-selected={level === "province"}
              onClick={() => {
                setHoveredFeature(null);
                setLevel("province");
              }}
              className={cn(
                "min-h-[44px] px-3.5 border transition-colors cursor-pointer whitespace-nowrap",
                level === "province"
                  ? "border-accent bg-accent/15 text-accent font-semibold"
                  : "border-rule text-slate-400 hover:text-foreground hover:border-rule-strong"
              )}
            >
              01 · Philippines
            </button>
            <span className="text-slate-500" aria-hidden>
              /
            </span>
            <button
              type="button"
              role="tab"
              aria-selected={level === "municipality"}
              onClick={() => {
                setHoveredFeature(null);
                setLevel("municipality");
              }}
              className={cn(
                "min-h-[44px] px-3.5 border transition-colors cursor-pointer whitespace-nowrap",
                level === "municipality"
                  ? "border-accent bg-accent/15 text-accent font-semibold"
                  : "border-rule text-slate-400 hover:text-foreground hover:border-rule-strong"
              )}
            >
              02 · {selectedProvinceName}
            </button>
            <span className="text-slate-500" aria-hidden>
              /
            </span>
            <button
              type="button"
              role="tab"
              aria-selected={level === "barangay"}
              disabled={!selectedMunicipalityPsgc}
              onClick={() => {
                setHoveredFeature(null);
                setLevel("barangay");
              }}
              className={cn(
                "min-h-[44px] px-3.5 border transition-colors whitespace-nowrap",
                !selectedMunicipalityPsgc
                  ? "border-rule text-slate-600 cursor-not-allowed opacity-50"
                  : level === "barangay"
                    ? "border-accent bg-accent/15 text-accent font-semibold cursor-pointer"
                    : "border-rule text-slate-400 hover:text-foreground hover:border-rule-strong cursor-pointer"
              )}
            >
              03 · {selectedMunicipalityName || "Barangays"}
            </button>
          </div>

          {/* Interactive Mode & Status Filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Map display mode"
              className="flex items-center gap-1"
            >
              <span className="text-[11px] uppercase tracking-wider text-slate-500 mr-1">
                Mode:
              </span>
              {(
                [
                  { value: "explore", label: "Explore" },
                  { value: "spotlight", label: "Spotlight" },
                  { value: "status", label: "Status" },
                ] as const
              ).map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={mapMode === m.value}
                  onClick={() => setMapMode(m.value)}
                  className={cn(
                    "min-h-[44px] px-2.5 border transition-colors cursor-pointer whitespace-nowrap",
                    mapMode === m.value
                      ? "border-accent bg-accent text-background font-semibold"
                      : "border-rule text-slate-400 hover:text-foreground hover:border-rule-strong"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Filter contributions by status"
              className="flex items-center gap-1"
            >
              {(
                [
                  { value: "all", label: "All" },
                  { value: "Active", label: "Active" },
                  { value: "Work in Progress", label: "WIP" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={statusFilter === opt.value}
                  onClick={() => setStatusFilter(opt.value)}
                  className={cn(
                    "min-h-[44px] px-2.5 border transition-colors cursor-pointer whitespace-nowrap",
                    statusFilter === opt.value
                      ? "border-accent bg-accent/15 text-accent font-semibold"
                      : "border-rule text-slate-400 hover:text-foreground hover:border-rule-strong"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Scalable Province Chapters + Searchable LGU Jump Combobox */}
        <div className="px-4 py-3 md:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 mr-1">
              Chapters:
            </span>
            {provinceChapters.map((chap) => {
              const isSelected = selectedProvincePsgc === chap.psgc;
              return (
                <button
                  key={chap.psgc}
                  type="button"
                  onClick={() => drillIntoProvince(chap.psgc, chap.name)}
                  className={cn(
                    "min-h-[44px] px-3 border inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap",
                    isSelected
                      ? "border-accent bg-accent text-background font-semibold"
                      : "border-accent/50 bg-accent/10 text-accent hover:bg-accent/20"
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "h-2 w-2",
                      isSelected ? "bg-background" : "bg-accent"
                    )}
                  />
                  {chap.name} ({chap.badge})
                </button>
              );
            })}
          </div>

          {/* Searchable LGU Combobox (scales to 18+ Tarlac & Pangasinan LGUs) */}
          <div ref={lguBoxRef} className="relative w-full sm:w-72">
            <input
              type="text"
              role="combobox"
              aria-expanded={lguMenuOpen}
              aria-controls="bettergov-lgu-listbox"
              aria-label="Search and jump to a BetterGov province or municipality"
              value={lguQuery}
              onFocus={() => setLguMenuOpen(true)}
              onChange={(e) => {
                setLguQuery(e.target.value);
                setLguMenuOpen(true);
              }}
              placeholder={`Filter my contributions (${betterGovProvinceProjects.length + betterGovProjects.length} portals)...`}
              className="w-full min-h-[44px] border border-rule-strong bg-background px-3 pr-8 font-mono text-xs text-foreground placeholder:text-slate-500 focus:outline-none focus:border-accent"
            />
            {lguQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setLguQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-1 text-slate-400 hover:text-foreground cursor-pointer"
              >
                ×
              </button>
            )}

            {lguMenuOpen && (
              <ul
                id="bettergov-lgu-listbox"
                role="listbox"
                className="absolute right-0 left-0 top-full mt-1 z-30 max-h-64 overflow-y-auto border border-rule-strong bg-background shadow-lg divide-y divide-rule"
              >
                {searchableLgus.length === 0 ? (
                  <li className="px-3 py-3 text-slate-500">
                    No matching LGU found.
                  </li>
                ) : (
                  searchableLgus.map((item) => (
                    <li key={item.key} role="option" aria-selected={false}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProvincePsgc(item.provincePsgc);
                          setSelectedProvinceName(item.provinceName);
                          setSelectedMunicipalityPsgc(
                            item.municipalityPsgc ?? ""
                          );
                          setSelectedMunicipalityName(
                            item.municipalityName ?? ""
                          );
                          setSelectedBarangayPsgc(null);
                          setLevel("municipality");
                          setLguQuery("");
                          setLguMenuOpen(false);
                        }}
                        className="w-full px-3 py-2.5 text-left hover:bg-surface-hover transition-colors cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-foreground font-semibold truncate">
                            {item.label}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {item.sublabel}
                          </div>
                        </div>
                        <span className="shrink-0 border border-accent/40 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-accent">
                          {item.status === "Active" ? "Active" : "WIP"}
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Interactive SVG Map + Dossier Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: SVG Map Canvas */}
        <div className="lg:col-span-7 relative border-b lg:border-b-0 lg:border-r border-rule bg-background/40 p-4 md:p-6">
          <div className="flex items-center justify-between gap-4 mb-3 font-mono text-[11px] text-slate-400">
            <span>
              {level === "province" &&
                `PHILIPPINES · ${projected.length || 82} PROVINCES (CLICK TO INSPECT · CLICK AGAIN TO DRILL DOWN)`}
              {level === "municipality" &&
                `${selectedProvinceName.toUpperCase()} · ${projected.length || "—"} MUNICIPALITIES & CITIES`}
              {level === "barangay" &&
                `${selectedMunicipalityName.toUpperCase()} · ${projected.length || "—"} BARANGAYS`}
            </span>
            {level !== "province" && (
              <button
                type="button"
                onClick={() => {
                  setHoveredFeature(null);
                  setLevel(level === "barangay" ? "municipality" : "province");
                }}
                className="min-h-[44px] px-2.5 border border-rule hover:border-accent text-slate-300 hover:text-accent transition-colors cursor-pointer shrink-0"
              >
                ← Up a level
              </button>
            )}
          </div>

          {/* Contribution Coverage Percentage Bar */}
          <div className="mb-3 border border-rule bg-background/70 px-3.5 py-2.5 font-mono text-xs space-y-2.5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">
                  {coverageStats.label}
                </span>
                <div className="flex items-center gap-2.5">
                  <span className="text-slate-400">
                    {coverageStats.contributed} / {coverageStats.total}{" "}
                    {coverageStats.unit}
                  </span>
                  <span className="border border-accent/60 bg-accent/15 px-1.5 py-0.5 text-accent font-semibold tabular-nums">
                    {coverageStats.percent === 100
                      ? "100%"
                      : coverageStats.percent === 0
                        ? "0%"
                        : `${coverageStats.percent.toFixed(1)}%`}
                  </span>
                </div>
              </div>
              <div className="mt-1.5 h-1.5 w-full bg-rule overflow-hidden">
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(coverageStats.contributed > 0 ? 2 : 0, coverageStats.percent))}%`,
                  }}
                />
              </div>
            </div>

            {coverageStats.nationalLgus && (
              <div className="pt-2 border-t border-rule">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400">
                    Total PH Municipalities &amp; Cities
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="text-slate-400">
                      {coverageStats.nationalLgus.contributed} /{" "}
                      {coverageStats.nationalLgus.total.toLocaleString()} LGUs
                    </span>
                    <span className="border border-accent/60 bg-accent/15 px-1.5 py-0.5 text-accent font-semibold tabular-nums">
                      {coverageStats.nationalLgus.percent === 0
                        ? "0%"
                        : `${coverageStats.nationalLgus.percent.toFixed(2)}%`}
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-rule overflow-hidden">
                  <div
                    className="h-full bg-accent transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(coverageStats.nationalLgus.contributed > 0 ? 1.5 : 0, coverageStats.nationalLgus.percent))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <div
            ref={mapBoxRef}
            onPointerDown={(e) => {
              if (e.button !== 0 || zoom <= 1.01) return;
              dragRef.current = {
                active: true,
                moved: false,
                startClientX: e.clientX,
                startClientY: e.clientY,
                startVbX: viewBox.x,
                startVbY: viewBox.y,
              };
              setIsDragging(true);
            }}
            onPointerMove={(e) => {
              if (mapBoxRef.current) {
                const rect = mapBoxRef.current.getBoundingClientRect();
                setPointerPos({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                });
              }
              if (!dragRef.current.active || !mapBoxRef.current) return;
              const dxPx = e.clientX - dragRef.current.startClientX;
              const dyPx = e.clientY - dragRef.current.startClientY;
              if (Math.hypot(dxPx, dyPx) > 4) {
                dragRef.current.moved = true;
              }
              const rect = mapBoxRef.current.getBoundingClientRect();
              if (rect.width <= 0 || rect.height <= 0) return;
              const dxSvg = (dxPx / rect.width) * viewBox.w;
              const dySvg = (dyPx / rect.height) * viewBox.h;
              setViewBox((prev) =>
                clampViewBox(
                  dragRef.current.startVbX - dxSvg,
                  dragRef.current.startVbY - dySvg,
                  prev.w
                )
              );
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
              setIsDragging(false);
              setTimeout(() => {
                dragRef.current.moved = false;
              }, 0);
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
              setIsDragging(false);
              setPointerPos(null);
            }}
            className={cn(
              "relative aspect-[800/560] w-full border border-rule bg-background overflow-hidden touch-none",
              zoom > 1.01
                ? isDragging
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : "cursor-default"
            )}
          >
            {/* Top-right Zoom & Focus Controls */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-3 right-3 z-20 flex items-center border border-rule-strong bg-background/90 font-mono text-xs"
            >
              {(level === "province" ||
                (level === "municipality" &&
                  selectedProvincePsgc === betterGovInfo.provincePsgc)) && (
                <button
                  type="button"
                  aria-label="Focus on BetterGov contributions"
                  onClick={focusContributions}
                  className="min-h-[44px] px-3 border-r border-rule text-[11px] text-accent hover:bg-accent/15 cursor-pointer transition-colors"
                >
                  Focus
                </button>
              )}
              <button
                type="button"
                aria-label="Zoom out"
                disabled={zoom <= 1.01}
                onClick={() => zoomBy(0.75)}
                className="min-h-[44px] min-w-[44px] px-2.5 border-r border-rule text-foreground hover:text-accent disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                −
              </button>
              <span className="px-2.5 text-[11px] text-slate-300 tabular-nums select-none">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                disabled={zoom >= 11.9}
                onClick={() => zoomBy(1.35)}
                className="min-h-[44px] min-w-[44px] px-2.5 border-l border-rule text-foreground hover:text-accent disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                +
              </button>
              {zoom > 1.01 && (
                <button
                  type="button"
                  aria-label="Reset zoom"
                  onClick={resetZoom}
                  className="min-h-[44px] px-3 border-l border-rule text-[11px] text-accent hover:bg-accent/15 cursor-pointer transition-colors"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Floating Cursor-Following Tooltip */}
            {hoveredFeature && pointerPos && !isDragging && (
              <div
                aria-hidden
                className="pointer-events-none absolute z-30 border border-accent/70 bg-background/95 px-3 py-2 font-mono text-[11px] shadow-md max-w-[230px]"
                style={{
                  left: Math.min(
                    Math.max(12, pointerPos.x + 14),
                    (mapBoxRef.current?.clientWidth ?? 400) - 242
                  ),
                  top: Math.max(
                    12,
                    pointerPos.y > (mapBoxRef.current?.clientHeight ?? 300) - 90
                      ? pointerPos.y - 68
                      : pointerPos.y + 14
                  ),
                }}
              >
                <div className="font-semibold text-foreground truncate">
                  {hoveredFeature.name}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-400">
                  PSGC {hoveredFeature.psgc}
                  {hoveredFeature.areaKm2 !== undefined
                    ? ` · ${hoveredFeature.areaKm2} km²`
                    : ""}
                </div>
                {(() => {
                  const pProj = contributionsByProvPsgc.get(
                    hoveredFeature.psgc
                  );
                  const mProj = contributionsByMuniPsgc.get(
                    hoveredFeature.psgc
                  );
                  const matched = mProj ?? pProj ?? (level === "municipality" ? activeProvinceProject : undefined);
                  if (matched) {
                    return (
                      <div className="mt-1 text-[10px] text-accent uppercase tracking-wider">
                        {matched.name} · {matched.status}
                      </div>
                    );
                  }
                  return (
                    <div className="mt-1 text-[10px] text-slate-500">
                      Click to inspect · Double-click to drill
                    </div>
                  );
                })()}
              </div>
            )}
            {/* Subtle technical coordinate grid */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "linear-gradient(to right, var(--rule) 1px, transparent 1px), linear-gradient(to bottom, var(--rule) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
            />

            {loadingGeo && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 font-mono text-xs text-accent">
                Loading boundaries...
              </div>
            )}

            {geoError && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-background/90">
                <p className="font-mono text-xs text-red-400">{geoError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setGeoError(null);
                    setLevel("province");
                  }}
                  className="mt-4 min-h-[44px] px-4 border border-rule text-xs font-mono text-foreground hover:border-accent cursor-pointer"
                >
                  Return to Philippines Map
                </button>
              </div>
            )}

            <svg
              viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
              className="relative w-full h-full select-none"
              role="img"
              aria-label={`Interactive ${level} boundary map`}
            >
              <defs>
                <pattern
                  id="bettergov-wip-hatch"
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="6" height="6" fill="var(--accent)" fillOpacity="0.16" />
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="6"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    strokeOpacity="0.65"
                  />
                </pattern>
              </defs>
              {projected.map((feature) => {
                const provProject =
                  level === "province"
                    ? contributionsByProvPsgc.get(feature.psgc)
                    : undefined;
                const isFullProvinceContribution =
                  Boolean(provProject) &&
                  (statusFilter === "all" ||
                    provProject?.status === statusFilter);
                const isPangasinanOutline =
                  level === "province" &&
                  feature.psgc === betterGovInfo.provincePsgc;
                const muniProject =
                  level === "municipality"
                    ? contributionsByMuniPsgc.get(feature.psgc)
                    : undefined;
                const isContributedMuni =
                  (Boolean(muniProject) &&
                    (statusFilter === "all" ||
                      muniProject?.status === statusFilter)) ||
                  (level === "municipality" &&
                    Boolean(activeProvinceProject) &&
                    (statusFilter === "all" ||
                      activeProvinceProject?.status === statusFilter));
                const isSelected =
                  (level === "province" &&
                    selectedProvincePsgc === feature.psgc) ||
                  (level === "municipality" &&
                    selectedMunicipalityPsgc === feature.psgc) ||
                  (level === "barangay" &&
                    selectedBarangayPsgc === feature.psgc);
                const isHovered = hoveredFeature?.id === feature.id;

                let fill = "var(--surface)";
                let fillOpacity = mapMode === "spotlight" ? 0.18 : 0.8;
                let stroke = "var(--rule-strong)";
                let strokeOpacity = mapMode === "spotlight" ? 0.28 : 1;
                let strokeWidth = 0.8;

                const featureStatus =
                  muniProject?.status ??
                  provProject?.status ??
                  (level === "municipality"
                    ? activeProvinceProject?.status
                    : undefined);

                if (
                  level === "barangay" &&
                  (activeProject || activeProvinceProject)
                ) {
                  fill = isSelected
                    ? "var(--accent)"
                    : isHovered
                      ? "var(--accent)"
                      : "var(--surface)";
                  fillOpacity = isSelected ? 0.55 : isHovered ? 0.35 : 0.8;
                  stroke =
                    isSelected || isHovered
                      ? "var(--accent)"
                      : "color-mix(in srgb, var(--accent) 45%, var(--rule-strong))";
                  strokeOpacity = 1;
                  strokeWidth = isSelected ? 2 : 1;
                } else if (isFullProvinceContribution || isContributedMuni) {
                  const isWipInStatusMode =
                    mapMode === "status" &&
                    featureStatus === "Work in Progress";
                  fill = isWipInStatusMode
                    ? "url(#bettergov-wip-hatch)"
                    : "var(--accent)";
                  fillOpacity = isWipInStatusMode
                    ? 1
                    : mapMode === "spotlight"
                      ? isSelected
                        ? 0.9
                        : 0.78
                      : isSelected
                        ? 0.65
                        : isHovered
                          ? 0.5
                          : activeProvinceProject && level === "municipality"
                            ? 0.25
                            : 0.45;
                  stroke = "var(--accent)";
                  strokeOpacity = 1;
                  strokeWidth = isSelected ? 2.2 : 1.4;
                } else if (isPangasinanOutline) {
                  // Outline Pangasinan cleanly without shading the whole province;
                  // only Rosales & Villasis are shaded via provinceOverlayMunis.
                  fill =
                    isSelected || isHovered
                      ? "var(--surface-hover)"
                      : "var(--surface)";
                  fillOpacity =
                    mapMode === "spotlight"
                      ? 0.22
                      : isSelected || isHovered
                        ? 0.95
                        : 0.8;
                  stroke = "var(--accent)";
                  strokeOpacity = 0.85;
                  strokeWidth = isSelected ? 1.8 : 1.2;
                } else if (isSelected || isHovered) {
                  fill = "var(--surface-hover)";
                  fillOpacity = mapMode === "spotlight" ? 0.55 : 0.95;
                  stroke = "var(--foreground)";
                  strokeOpacity = 1;
                  strokeWidth = 1.5;
                }

                return (
                  <g
                    key={feature.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${feature.name}${isFullProvinceContribution || isPangasinanOutline || isContributedMuni ? " — BetterGov contribution" : ""}`}
                    onClick={() => handleFeatureClick(feature)}
                    onDoubleClick={() => {
                      if (level === "province") {
                        drillIntoProvince(feature.psgc, feature.name);
                      } else if (level === "municipality") {
                        drillIntoMunicipality(feature.psgc, feature.name);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleFeatureClick(feature);
                      }
                    }}
                    onMouseEnter={() => setHoveredFeature(feature)}
                    onMouseLeave={() =>
                      setHoveredFeature((prev) =>
                        prev?.id === feature.id ? null : prev
                      )
                    }
                    className="cursor-pointer outline-none"
                  >
                    <path
                      d={feature.path}
                      fill={fill}
                      fillOpacity={fillOpacity}
                      stroke={stroke}
                      strokeOpacity={strokeOpacity}
                      strokeWidth={strokeWidth}
                      vectorEffect="non-scaling-stroke"
                      className="transition-colors duration-150"
                    />
                  </g>
                );
              })}

              {/* Contributed municipality overlays on the national map (Rosales & Villasis only) */}
              {level === "province" &&
                provinceOverlayMunis.map((muni) => {
                  const overlayProj = contributionsByMuniPsgc.get(muni.psgc);
                  const isWipHatch =
                    mapMode === "status" &&
                    overlayProj?.status === "Work in Progress";
                  return (
                    <g
                      key={`overlay-${muni.id}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${muni.name}, Pangasinan — BetterGov contribution`}
                      onClick={() => {
                        if (dragRef.current.moved) return;
                        setSelectedProvincePsgc(betterGovInfo.provincePsgc);
                        setSelectedProvinceName(betterGovInfo.province);
                        setSelectedMunicipalityPsgc(muni.psgc);
                        setSelectedMunicipalityName(muni.name);
                        setLevel("municipality");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedProvincePsgc(betterGovInfo.provincePsgc);
                          setSelectedProvinceName(betterGovInfo.province);
                          setSelectedMunicipalityPsgc(muni.psgc);
                          setSelectedMunicipalityName(muni.name);
                          setLevel("municipality");
                        }
                      }}
                      onMouseEnter={() => setHoveredFeature(muni)}
                      onMouseLeave={() =>
                        setHoveredFeature((prev) =>
                          prev?.id === muni.id ? null : prev
                        )
                      }
                      className="cursor-pointer outline-none"
                    >
                      <path
                        d={muni.path}
                        fill={
                          isWipHatch
                            ? "url(#bettergov-wip-hatch)"
                            : "var(--accent)"
                        }
                        fillOpacity={
                          isWipHatch ? 1 : mapMode === "spotlight" ? 0.95 : 0.85
                        }
                        stroke="var(--accent)"
                        strokeWidth={1.6}
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  );
                })}

              {/* Labels & Markers for highlighted areas */}
              {projected.map((feature) => {
                const isContributedProvince =
                  level === "province" &&
                  (feature.psgc === betterGovInfo.provincePsgc ||
                    contributionsByProvPsgc.has(feature.psgc));
                const isContributedMuni =
                  level === "municipality" &&
                  contributionsByMuniPsgc.has(feature.psgc);
                const showActiveProvinceLabel =
                  level === "province" &&
                  (isContributedProvince ||
                    selectedProvincePsgc === feature.psgc ||
                    hoveredFeature?.id === feature.id);
                const showBarangaySelectedLabel =
                  level === "barangay" &&
                  (selectedBarangayPsgc === feature.psgc ||
                    hoveredFeature?.id === feature.id);

                if (
                  !showActiveProvinceLabel &&
                  !isContributedMuni &&
                  !showBarangaySelectedLabel
                ) {
                  return null;
                }

                return (
                  <g
                    key={`lbl-${feature.id}`}
                    className="pointer-events-none"
                    transform={`translate(${feature.cx}, ${feature.cy}) scale(${1 / zoom})`}
                  >
                    {(isContributedProvince || isContributedMuni) && (
                      <rect
                        x={-4}
                        y={-4}
                        width={8}
                        height={8}
                        fill="var(--accent)"
                        stroke="var(--background)"
                        strokeWidth={1.5}
                      />
                    )}
                    <text
                      y={isContributedProvince || isContributedMuni ? -10 : 4}
                      textAnchor="middle"
                      className="fill-foreground font-mono text-[11px] font-semibold"
                      style={{
                        paintOrder: "stroke",
                        stroke: "var(--background)",
                        strokeWidth: 3.5,
                        strokeLinejoin: "round",
                      }}
                    >
                      {feature.name}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Bottom-left Hover Readout */}
            <div className="pointer-events-none absolute bottom-3 left-3 border border-rule-strong bg-background/90 px-3 py-2 font-mono text-xs">
              {hoveredFeature ? (
                <div className="flex items-center gap-3">
                  <span className="text-foreground font-semibold">
                    {hoveredFeature.name}
                  </span>
                  <span className="text-slate-500">
                    PSGC {hoveredFeature.psgc}
                  </span>
                  {hoveredFeature.areaKm2 !== undefined && (
                    <span className="text-slate-400">
                      {hoveredFeature.areaKm2} km²
                    </span>
                  )}
                  {((level === "province" &&
                    (hoveredFeature.psgc === betterGovInfo.provincePsgc ||
                      contributionsByProvPsgc.has(hoveredFeature.psgc))) ||
                    (level === "municipality" &&
                      (contributionsByMuniPsgc.has(hoveredFeature.psgc) ||
                        Boolean(activeProvinceProject)))) && (
                    <span className="text-accent uppercase tracking-wider text-[10px]">
                      Active Contribution
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-slate-500">
                  Hover any{" "}
                  {level === "province"
                    ? "province"
                    : level === "municipality"
                      ? "municipality"
                      : "barangay"}{" "}
                  to inspect PSGC metadata
                </span>
              )}
            </div>
          </div>

          {/* Legend & Controls Hint */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-slate-400">
            <div className="flex flex-wrap items-center gap-5">
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 border border-accent bg-accent/55" />
                {mapMode === "status"
                  ? "Active Portal"
                  : "Active BetterGov Contribution"}
              </span>
              {mapMode === "status" && (
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-3 w-3 border border-accent"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(45deg, var(--accent) 0 2px, transparent 2px 5px)",
                    }}
                  />
                  Work in Progress
                </span>
              )}
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 border border-rule-strong bg-surface" />
                Other{" "}
                {level === "province"
                  ? "Provinces"
                  : level === "municipality"
                    ? "Municipalities"
                    : "Barangays"}
              </span>
            </div>
            <span className="text-[10px] text-slate-500">
              Scroll to zoom · Drag to pan · + / − / 0 · Esc
            </span>
          </div>
        </div>

        {/* Right: Municipal / Barangay Contributions Dossier */}
        <div className="lg:col-span-5 p-5 md:p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-400">
              <span>
                {level === "province"
                  ? "National / Provincial Overview"
                  : level === "municipality"
                    ? "Municipal Dossier"
                    : "Barangay Coverage"}
              </span>
              <span className="text-accent">
                PSGC{" "}
                {level === "province"
                  ? selectedProvincePsgc
                  : level === "barangay" && selectedBarangay
                    ? selectedBarangay.psgc
                    : selectedMunicipalityPsgc || selectedProvincePsgc}
              </span>
            </div>

            {level === "province" ? (
              activeProvinceProject ? (
                <div className="mt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl text-foreground">
                      Province of {activeProvinceProject.province}
                    </h2>
                    <span className="inline-flex items-center gap-1.5 border border-accent/70 bg-accent/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                      <span className="relative h-1.5 w-1.5 bg-accent pulse" />
                      {activeProvinceProject.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-400">
                    {activeProvinceProject.name} · {activeProvinceProject.role} ·{" "}
                    {activeProvinceProject.municipalityCount} LGUs
                  </p>

                  <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                    {activeProvinceProject.summary}
                  </p>

                  <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    Province-Wide Contributions
                  </p>
                  <ul className="mt-2.5 space-y-2.5">
                    {activeProvinceProject.contributions.map((c) => (
                      <li
                        key={c.title}
                        className="border border-rule bg-background/60 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {c.title}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-accent border border-accent/40 px-1.5 py-0.5">
                            {c.scope}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                          {c.detail}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() =>
                      drillIntoProvince(
                        activeProvinceProject.provincePsgc,
                        activeProvinceProject.province
                      )
                    }
                    className="mt-5 w-full min-h-[44px] bg-accent text-background font-mono text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Open {activeProvinceProject.province} Municipalities Map →
                  </button>
                </div>
              ) : selectedProvincePsgc === betterGovInfo.provincePsgc ? (
                <div className="mt-4">
                  <h2 className="font-display text-2xl text-foreground">
                    Province of Pangasinan
                  </h2>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    Active BetterGov.ph civic-tech chapter in the Philippines —
                    currently spanning{" "}
                    <strong className="text-foreground">
                      {betterGovProjects.length} municipalities
                    </strong>{" "}
                    and{" "}
                    <strong className="text-foreground">
                      {betterGovProjects.reduce(
                        (sum, p) => sum + p.barangayCount,
                        0
                      )}{" "}
                      barangays
                    </strong>
                    .
                  </p>

                  <div className="mt-5 space-y-3">
                    {betterGovProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="border border-rule-strong bg-background/60 p-4 hover:border-accent transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-accent font-semibold">
                              {proj.municipality}, {proj.province}
                            </span>
                            <span className="inline-flex items-center gap-1.5 border border-accent/70 bg-accent/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-accent">
                              <span
                                className={cn(
                                  "relative h-1.5 w-1.5 bg-accent",
                                  proj.status === "Active" && "pulse"
                                )}
                              />
                              {proj.status}
                            </span>
                          </div>
                          <span className="text-slate-400">
                            {proj.barangayCount} Barangays
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs text-slate-300">
                          {proj.name} · {proj.role}
                        </p>

                        <div className="mt-3 pt-2.5 border-t border-rule flex flex-wrap items-center justify-between gap-3 font-mono text-[11px]">
                          <div className="flex flex-wrap items-center gap-3">
                            {proj.url && (
                              <a
                                href={proj.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-accent hover:underline"
                              >
                                {proj.url.replace(/^https?:\/\//, "")} ↗
                              </a>
                            )}
                            {proj.github && (
                              <a
                                href={proj.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-slate-300 hover:text-accent transition-colors"
                              >
                                GitHub ↗
                              </a>
                            )}
                            <a
                              href={betterGovInfo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-400 hover:text-accent transition-colors"
                            >
                              bettergov.ph ↗
                            </a>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProvincePsgc(proj.provincePsgc);
                              setSelectedProvinceName(proj.province);
                              setSelectedMunicipalityPsgc(proj.municipalityPsgc);
                              setSelectedMunicipalityName(proj.municipality);
                              setLevel("municipality");
                            }}
                            className="text-foreground hover:text-accent font-semibold transition-colors cursor-pointer"
                          >
                            Inspect on map →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      drillIntoProvince(
                        betterGovInfo.provincePsgc,
                        betterGovInfo.province
                      )
                    }
                    className="mt-5 w-full min-h-[44px] bg-accent text-background font-mono text-xs font-semibold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Open Pangasinan Municipalities Map →
                  </button>
                </div>
              ) : (
                <div className="mt-4">
                  <h2 className="font-display text-2xl text-foreground">
                    {selectedProvinceName}
                  </h2>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                    No direct BetterGov contribution logged for{" "}
                    {selectedProvinceName} yet. Tarlac (province-wide) and
                    Rosales &amp; Villasis in Pangasinan (highlighted in gold)
                    are active chapters.
                  </p>

                  <div className="mt-5 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        drillIntoProvince(
                          selectedProvincePsgc,
                          selectedProvinceName
                        )
                      }
                      className="w-full min-h-[44px] border border-rule-strong text-slate-300 font-mono text-xs hover:border-accent hover:text-accent transition-colors cursor-pointer"
                    >
                      Inspect {selectedProvinceName} Municipalities →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProvincePsgc(betterGovInfo.provincePsgc);
                        setSelectedProvinceName(betterGovInfo.province);
                        if (!selectedMunicipalityPsgc.startsWith("1055")) {
                          setSelectedMunicipalityPsgc("105531000");
                          setSelectedMunicipalityName("Rosales");
                        }
                      }}
                      className="w-full min-h-[44px] border border-accent/60 bg-accent/10 text-accent font-mono text-xs hover:bg-accent/20 transition-colors cursor-pointer"
                    >
                      Jump back to Pangasinan
                    </button>
                  </div>
                </div>
              )
            ) : activeProject &&
              selectedProvincePsgc === betterGovInfo.provincePsgc ? (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl text-foreground">
                    {activeProject.municipality}, {activeProject.province}
                  </h2>
                  <span className="border border-accent/70 bg-accent/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                    {activeProject.status}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  {activeProject.name} · {activeProject.role} ·{" "}
                  {activeProject.barangayCount} Barangays
                </p>

                <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                  {activeProject.summary}
                </p>

                <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Contributions in {activeProject.municipality}
                </p>
                <ul className="mt-2.5 space-y-2.5">
                  {activeProject.contributions.map((c) => (
                    <li
                      key={c.title}
                      className="border border-rule bg-background/60 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {c.title}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-accent border border-accent/40 px-1.5 py-0.5">
                          {c.scope}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                        {c.detail}
                      </p>
                    </li>
                  ))}
                </ul>

                {level === "municipality" && (
                  <button
                    type="button"
                    onClick={() =>
                      drillIntoMunicipality(
                        activeProject.municipalityPsgc,
                        activeProject.municipality
                      )
                    }
                    className="mt-5 w-full min-h-[44px] border border-accent bg-accent/15 text-accent font-mono text-xs font-semibold uppercase tracking-wider hover:bg-accent hover:text-background transition-colors cursor-pointer"
                  >
                    Divide into {activeProject.barangayCount} Barangays →
                  </button>
                )}

                {level === "barangay" && (
                  <div className="mt-5 border-t border-rule pt-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="barangay-filter"
                        className="font-mono text-[11px] uppercase tracking-wider text-slate-400"
                      >
                        Barangay Index ({barangayList.length})
                      </label>
                      {selectedBarangay && (
                        <span className="font-mono text-xs text-accent">
                          Selected: Brgy. {selectedBarangay.name}
                        </span>
                      )}
                    </div>
                    <input
                      id="barangay-filter"
                      type="text"
                      value={barangayQuery}
                      onChange={(e) => setBarangayQuery(e.target.value)}
                      placeholder={`Filter ${activeProject.municipality} barangays...`}
                      className="w-full min-h-[44px] border border-rule-strong bg-background px-3 font-mono text-xs text-foreground placeholder:text-slate-500 focus:outline-none focus:border-accent"
                    />
                    <div className="mt-2 max-h-44 overflow-y-auto border border-rule bg-background/60 divide-y divide-rule">
                      {barangayList.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBarangayPsgc(b.psgc)}
                          className={cn(
                            "w-full min-h-[38px] px-3 py-1.5 text-left font-mono text-xs flex items-center justify-between transition-colors cursor-pointer",
                            selectedBarangayPsgc === b.psgc
                              ? "bg-accent/20 text-accent font-semibold"
                              : "text-slate-300 hover:bg-surface-hover"
                          )}
                        >
                          <span>Brgy. {b.name}</span>
                          <span className="text-[10px] text-slate-500">
                            {b.psgc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : activeProvinceProject ? (
              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl text-foreground">
                    {(level === "municipality" || level === "barangay") &&
                    selectedMunicipalityName
                      ? `${selectedMunicipalityName}, ${activeProvinceProject.province}`
                      : `Province of ${activeProvinceProject.province}`}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 border border-accent/70 bg-accent/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                    <span className="relative h-1.5 w-1.5 bg-accent pulse" />
                    {activeProvinceProject.status}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  Covered under {activeProvinceProject.name} (Province-wide ·{" "}
                  {activeProvinceProject.municipalityCount} LGUs)
                </p>

                <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                  {activeProvinceProject.summary}
                </p>

                <p className="mt-5 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  {activeProvinceProject.name} Contributions
                </p>
                <ul className="mt-2.5 space-y-2.5">
                  {activeProvinceProject.contributions.map((c) => (
                    <li
                      key={c.title}
                      className="border border-rule bg-background/60 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {c.title}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-accent border border-accent/40 px-1.5 py-0.5">
                          {c.scope}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                        {c.detail}
                      </p>
                    </li>
                  ))}
                </ul>

                {level === "municipality" && selectedMunicipalityPsgc && (
                  <button
                    type="button"
                    onClick={() =>
                      drillIntoMunicipality(
                        selectedMunicipalityPsgc,
                        selectedMunicipalityName
                      )
                    }
                    className="mt-5 w-full min-h-[44px] border border-accent bg-accent/15 text-accent font-mono text-xs font-semibold uppercase tracking-wider hover:bg-accent hover:text-background transition-colors cursor-pointer"
                  >
                    Inspect {selectedMunicipalityName} Barangays →
                  </button>
                )}

                {level === "barangay" && barangayList.length > 0 && (
                  <div className="mt-5 border-t border-rule pt-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="tarlac-barangay-filter"
                        className="font-mono text-[11px] uppercase tracking-wider text-slate-400"
                      >
                        Barangay Index ({barangayList.length})
                      </label>
                      {selectedBarangay && (
                        <span className="font-mono text-xs text-accent">
                          Selected: Brgy. {selectedBarangay.name}
                        </span>
                      )}
                    </div>
                    <input
                      id="tarlac-barangay-filter"
                      type="text"
                      value={barangayQuery}
                      onChange={(e) => setBarangayQuery(e.target.value)}
                      placeholder={`Filter ${selectedMunicipalityName} barangays...`}
                      className="w-full min-h-[44px] border border-rule-strong bg-background px-3 font-mono text-xs text-foreground placeholder:text-slate-500 focus:outline-none focus:border-accent"
                    />
                    <div className="mt-2 max-h-44 overflow-y-auto border border-rule bg-background/60 divide-y divide-rule">
                      {barangayList.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBarangayPsgc(b.psgc)}
                          className={cn(
                            "w-full min-h-[38px] px-3 py-1.5 text-left font-mono text-xs flex items-center justify-between transition-colors cursor-pointer",
                            selectedBarangayPsgc === b.psgc
                              ? "bg-accent/20 text-accent font-semibold"
                              : "text-slate-300 hover:bg-surface-hover"
                          )}
                        >
                          <span>Brgy. {b.name}</span>
                          <span className="text-[10px] text-slate-500">
                            {b.psgc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4">
                <h2 className="font-display text-2xl text-foreground">
                  {selectedMunicipalityName}, {selectedProvinceName}
                </h2>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  No direct BetterGov contribution logged for{" "}
                  {selectedMunicipalityName} yet. Highlighted municipalities in
                  gold represent active civic-tech portals and datasets.
                </p>

                {level === "municipality" && (
                  <button
                    type="button"
                    onClick={() =>
                      drillIntoMunicipality(
                        selectedMunicipalityPsgc,
                        selectedMunicipalityName
                      )
                    }
                    className="mt-4 w-full min-h-[44px] border border-rule-strong text-slate-300 font-mono text-xs hover:border-accent hover:text-accent transition-colors cursor-pointer"
                  >
                    Inspect {selectedMunicipalityName} Barangays →
                  </button>
                )}

                {level === "barangay" && barangayList.length > 0 && (
                  <div className="mt-4 border-t border-rule pt-4">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-2">
                      Barangays ({barangayList.length})
                    </p>
                    <div className="max-h-44 overflow-y-auto border border-rule bg-background/60 divide-y divide-rule">
                      {barangayList.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBarangayPsgc(b.psgc)}
                          className={cn(
                            "w-full min-h-[38px] px-3 py-1.5 text-left font-mono text-xs flex items-center justify-between transition-colors cursor-pointer",
                            selectedBarangayPsgc === b.psgc
                              ? "bg-accent/20 text-accent font-semibold"
                              : "text-slate-300 hover:bg-surface-hover"
                          )}
                        >
                          <span>Brgy. {b.name}</span>
                          <span className="text-[10px] text-slate-500">
                            {b.psgc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-rule pt-4 flex flex-wrap items-center gap-4 font-mono text-xs">
            {activeProject &&
              selectedProvincePsgc === betterGovInfo.provincePsgc && (
                <>
                  {activeProject.caseStudyHref && (
                    <Link
                      href={activeProject.caseStudyHref}
                      className="text-foreground hover:text-accent font-semibold transition-colors"
                    >
                      View case study →
                    </Link>
                  )}
                  {activeProject.url && (
                    <a
                      href={activeProject.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent hover:underline"
                    >
                      {activeProject.url.replace(/^https?:\/\//, "")} ↗
                    </a>
                  )}
                  {activeProject.github && (
                    <a
                      href={activeProject.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-300 hover:text-accent transition-colors"
                    >
                      GitHub ↗
                    </a>
                  )}
                </>
              )}
            {activeProvinceProject && (
              <>
                {activeProvinceProject.url && (
                  <a
                    href={activeProvinceProject.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline"
                  >
                    {activeProvinceProject.url.replace(/^https?:\/\//, "")} ↗
                  </a>
                )}
                {activeProvinceProject.github && (
                  <a
                    href={activeProvinceProject.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-accent transition-colors"
                  >
                    GitHub ↗
                  </a>
                )}
              </>
            )}
            <a
              href={betterGovInfo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-accent transition-colors"
            >
              bettergov.ph ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
