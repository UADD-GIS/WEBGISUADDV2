import {
  GARUD_AI_CONFIG,
  GARUD_AI_CONCEPTS,
  GARUD_AI_TOPICS,
  GARUD_AI_VAGUE
} from "../constants/garudAiTopics";
import { GIS_LAYERS, PROPERTY_EXPLORER_LAYERS } from "../constants/gisServices";
import { escapeHtml } from "../utils/formatters";

const HINDI = {
  "संपत्ति": "property",
  "सम्पत्ति": "property",
  "मकान": "makan",
  "घर": "ghar",
  "आवासीय": "residential",
  "व्यावसायिक": "commercial",
  "सरकारी": "sarkari",
  "वार्ड": "ward",
  "जिला": "district",
  "ज़िला": "district",
  "जिले": "district",
  "मंजिल": "floor",
  "मंज़िल": "floor",
  "कर": "tax",
  "टैक्स": "tax",
  "बकाया": "bakaya",
  "जमा": "jama",
  "सड़क": "road",
  "सड़कें": "road",
  "नदी": "river",
  "तालाब": "talab",
  "पार्क": "park",
  "उद्यान": "park",
  "कितनी": "kitni",
  "कितने": "kitne",
  "कितना": "kitna",
  "में": "me",
  "की": "ki",
  "के": "ke",
  "का": "ka",
  "है": "hai",
  "हैं": "hain",
  "कुल": "kul",
  "बताओ": "batao",
  "बताइए": "batao",
  "दिखाओ": "dikhao",
  "सूची": "list",
  "इंदौर": "indore",
  "भोपाल": "bhopal",
  "ग्वालियर": "gwalior",
  "जबलपुर": "jabalpur",
  "उज्जैन": "ujjain",
  "सागर": "sagar",
  "रीवा": "rewa",
  "सतना": "satna",
  "अनुसार": "wise",
  "नगर": "nagar",
  "निगम": "nigam",
  "पालिका": "palika",
  "परिषद": "parishad"
};

const SPELL = {
  sampattiya: "sampatti",
  sampattiyan: "sampatti",
  sampattiyon: "sampatti",
  properties: "property",
  propertys: "property",
  gharo: "ghar",
  makano: "makan",
  sadke: "sadak",
  sadkein: "sadak",
  sadkon: "sadak",
  wards: "ward",
  colonies: "colony",
  authorities: "authority",
  bodies: "body",
  facilities: "facility",
  lands: "land",
  "ज़": "ज",
  manjil: "floor",
  manzil: "floor",
  manzila: "floor",
  manjila: "floor",
  storeys: "storey",
  jile: "district",
  jila: "district",
  zila: "district",
  zilla: "district"
};

const KEEP_S = new Set([
  "ips",
  "mps",
  "abpas",
  "abpass",
  "status",
  "dewas",
  "is",
  "this",
  "paas",
  "pass",
  "us",
  "plus",
  "bus",
  "campus"
]);

const STOP = new Set(
  "what which how many much show give tell me about total count number detail data record in of for the a an is are on from with and please current live there all overall mujhe muje hame batao bataye bataiye btao kitna kitne kitni dikhao dikha dikhaye dikhaiye dena do de chahiye hai hain he h tha ka ke ki ko mein mai main me par pe se sambandhit jankari janakari kul sabhi saare sare wala wale wali vale konsa kaun kon kaunsi kaun-se kya aur bhi area-wise map zoom karo kare karke highlight uska unka inka yahan waha wahan wahaan isme usme unme inme unmein isi usi same it them these those there abhi sirf only city shahar town having have has whose where hota hote hoti raha rahe rahi i we want need see get find nikalo nikalkar laga lagao jo wo vo to hi ji sir kripya ek by per".split(
    " "
  )
);

const canon = (s) => s.normalize("NFD").replace(/[़]/g, "").normalize("NFC");
const HINDI_C = Object.fromEntries(Object.entries(HINDI).map(([k, v]) => [canon(k), v]));

export function tokenizeQuestion(text) {
  const s = canon(String(text ?? ""))
    .toLowerCase()
    .replace(/[०-९]/g, (d) => "०१२३४५६७८९".indexOf(d))
    .replace(/(\d),(?=\d{2,3}\b)/g, "$1")
    .replace(/>=/g, " gte ")
    .replace(/<=/g, " lte ")
    .replace(/>/g, " gt ")
    .replace(/</g, " lt ")
    .replace(/sq\.?\s*ft\.?|square\s+f(?:ee|oo)t/g, " sqft ")
    .replace(/(\d)(sqft|st|nd|rd|th)\b/g, "$1 $2")
    .replace(/\.(?!\d)/g, " ")
    .replace(/[^\p{L}\p{M}\p{N}.]+/gu, " ");

  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => HINDI_C[t] || t)
    .map((t) => SPELL[t] || t)
    .map((t) =>
      KEEP_S.has(t) || t.length <= 3 || !/^[a-z]+s$/.test(t) || /(ss|us|is|as)$/.test(t)
        ? t
        : t.slice(0, -1)
    )
    .map((t) => SPELL[t] || t);
}

const norm = (t) => tokenizeQuestion(t).join(" ");

export function createGarudEngine(options = {}) {
  const cfg = options.config || GARUD_AI_CONFIG;
  const doFetch = options.fetch || ((...a) => fetch(...a));
  const getFilters = options.getFilters || (() => ({}));

  const catalog = [];
  for (const group of options.layers || GIS_LAYERS) {
    if (cfg.excludeGroups.includes(group.title) || !group.url) continue;
    for (const l of group.layers || []) {
      catalog.push({
        id: l.id,
        title: l.title,
        group: group.title,
        url: group.url.replace(/\/$/, "")
      });
    }
  }
  const mis = options.mis ?? PROPERTY_EXPLORER_LAYERS.mis;
  if (mis) {
    catalog.push({
      id: mis.id,
      title: "Property MIS Records",
      group: "Property Information",
      url: mis.url.replace(/\/$/, "")
    });
  }

  const keyOf = (l) => `${l.group}|${l.title}`;
  const byKey = new Map(catalog.map((l) => [keyOf(l), l]));

  const metaCache = new Map();
  const queryCache = new Map();

  async function request(url, params) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = setTimeout(() => ctrl?.abort(), cfg.timeoutMs);
    try {
      const res = await doFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ f: "json", ...params }).toString(),
        signal: ctrl?.signal
      });
      if (!res.ok) throw new Error(`Service request failed (HTTP ${res.status})`);
      const data = await res.json();
      if (data.error) {
        throw new Error(
          [data.error.message, ...(data.error.details || [])].filter(Boolean).join(" — ") ||
            "ArcGIS error"
        );
      }
      return data;
    } catch (e) {
      if (e.name === "AbortError") {
        throw new Error(`Server ne ${cfg.timeoutMs / 1000} second mein jawab nahi diya.`);
      }
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  function cached(map, key, ttl, make) {
    const hit = map.get(key);
    if (hit && (!ttl || Date.now() - hit.at < ttl)) return hit.p;
    const p = make().catch((e) => {
      map.delete(key);
      throw e;
    });
    map.set(key, { p, at: Date.now() });
    return p;
  }

  const metadata = (l) => cached(metaCache, `${l.url}/${l.id}`, 0, () => request(`${l.url}/${l.id}`, {}));
  const query = (l, params) =>
    cached(queryCache, `${l.url}/${l.id}?${JSON.stringify(params)}`, cfg.cacheMs, () =>
      request(`${l.url}/${l.id}/query`, params)
    );

  async function queryAll(l, params) {
    const out = [];
    for (let page = 0; page < 50; page++) {
      const data = await query(l, out.length ? { ...params, resultOffset: String(out.length) } : params);
      out.push(...(data.features || []));
      if (!data.exceededTransferLimit) return out;
      if (!data.features?.length) break;
    }
    throw new Error(`${l.title}: poori list nahi mil saki (server transfer limit).`);
  }

  const findField = (info, name) =>
    (info.fields || []).find((f) => f.name.toLowerCase() === String(name).toLowerCase());
  const isNumeric = (f) => /Integer|Double|Single|OID/i.test(f.type || "");
  const sqlValue = (field, v) =>
    isNumeric(field) && String(v).trim() !== "" && Number.isFinite(Number(v))
      ? String(Number(v))
      : `'${String(v).replace(/'/g, "''")}'`;
  const oidName = (info) =>
    info.objectIdField || (info.fields || []).find((f) => f.type === "esriFieldTypeOID")?.name;
  const dataFields = (info) =>
    (info.fields || []).filter(
      (f) => !/OID|Geometry|Blob|Raster|GlobalID/i.test(f.type || "") && !/^shape/i.test(f.name)
    );
  const fieldLabel = (f) => (f.alias && f.alias !== f.name ? `${f.alias} (${f.name})` : f.name);

  function nameFieldOf(info, kind) {
    const list = info.fields || [];
    const patterns =
      kind === "district"
        ? [/^(districtname|district_name|dist_name|distname|district)$/i, /dist.*name/i]
        : kind === "ulb"
          ? [/^(ulbname|ulb_name)$/i, /ulb.*name|town.*name/i, /^name$/i]
          : [/^(wardname|ward_name)$/i, /ward.*name/i];
    for (const re of patterns) {
      const f = list.find((x) => re.test(x.name) || re.test(x.alias || ""));
      if (f) return f;
    }
    return null;
  }

  let gazetteerPromise = null;
  const cleanPlace = (s) =>
    norm(s)
      .replace(
        /\b(municipal corporation|municipal council|municipality|nagar nigam|nagar palika parishad|nagar palika|nagar parishad|nagar panchayat|district|ulb)\b/g,
        " "
      )
      .replace(/\s+/g, " ")
      .trim();

  function adminLayer(title) {
    const l = catalog.find((x) => x.title === title);
    if (!l) throw new Error(`${title} layer GIS_LAYERS mein nahi mili.`);
    return l;
  }

  function gazetteer() {
    if (gazetteerPromise) return gazetteerPromise;
    const load = async (title, level) => {
      const layer = adminLayer(title);
      const info = await metadata(layer);
      const nameF = nameFieldOf(info, level);
      const codeF = findField(info, level === "district" ? cfg.fields.district : cfg.fields.ulb);
      const distF = findField(info, cfg.fields.district);
      if (!nameF || !codeF) {
        throw new Error(`${title} mein naam/code field nahi mili.`);
      }
      const outFields = [...new Set([nameF.name, codeF.name, distF?.name].filter(Boolean))].join(",");
      const rows = await queryAll(layer, { where: "1=1", outFields, returnGeometry: "false" });
      return rows
        .map((r) => ({
          level,
          name: String(r.attributes[nameF.name] ?? "").trim(),
          key: cleanPlace(r.attributes[nameF.name] ?? ""),
          district: distF ? r.attributes[distF.name] : level === "district" ? r.attributes[codeF.name] : null,
          code: level === "ulb" ? r.attributes[codeF.name] : null
        }))
        .filter((p) => p.key && p.name);
    };
    gazetteerPromise = Promise.all([load("MP District", "district"), load("MP ULB", "ulb")])
      .then((a) => a.flat())
      .catch((e) => {
        gazetteerPromise = null;
        throw e;
      });
    return gazetteerPromise;
  }

  const placeId = (p) => (p ? `${p.level}:${p.district}:${p.code ?? ""}:${p.ward ?? ""}` : "all");
  const placeLabel = (p) =>
    !p
      ? "Poora Madhya Pradesh (koi area filter nahi)"
      : p.level === "district"
        ? `${p.name} District`
        : p.level === "ward"
          ? `Ward ${p.ward}, ${p.ulbName}`
          : `${p.name} (ULB)`;

  async function placeGeometry(p) {
    if (!p) return null;
    const layer = adminLayer(
      p.level === "district" ? "MP District" : p.level === "ulb" ? "MP ULB" : "MP Ward"
    );
    const info = await metadata(layer);
    const parts = [];
    const add = (name, v) => {
      const f = findField(info, name);
      if (!f) throw new Error(`${layer.title} mein ${name} field nahi hai.`);
      parts.push(`${f.name}=${sqlValue(f, v)}`);
    };
    if (p.level === "district") add(cfg.fields.district, p.district);
    else add(cfg.fields.ulb, p.code);
    if (p.level === "ward") add(cfg.fields.ward, p.ward);

    const data = await query(layer, {
      where: parts.join(" AND "),
      outFields: oidName(info) || "*",
      returnGeometry: "true",
      outSR: "4326",
      geometryPrecision: "6",
      maxAllowableOffset: "0.00002"
    });
    const rings = (data.features || []).flatMap((f) => f.geometry?.rings || []);
    return rings.length ? { rings, spatialReference: { wkid: 4326 } } : null;
  }

  function Sentence(list) {
    const used = new Array(list.length).fill(false);
    return {
      list,
      used,
      find(phrase) {
        const p = Array.isArray(phrase) ? phrase : phrase.split(" ");
        for (let i = 0; i + p.length <= list.length; i++) {
          if (p.every((w, j) => !used[i + j] && list[i + j] === w)) {
            return { start: i, end: i + p.length };
          }
        }
        return null;
      },
      take(span) {
        for (let i = span.start; i < span.end; i++) used[i] = true;
      },
      eat(...phrases) {
        let hit = false;
        for (const ph of phrases) {
          let s;
          while ((s = this.find(norm(ph)))) {
            this.take(s);
            hit = true;
          }
        }
        return hit;
      },
      leftover() {
        return list.filter((w, i) => !used[i] && !STOP.has(w));
      }
    };
  }

  function distance1(a, b) {
    if (Math.abs(a.length - b.length) > 1 || a === b) return false;
    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }

  const ask = (message, choices) => ({ type: "ask", message, choices });
  const refuse = (message) => ({ type: "refuse", message });

  let memory = { topic: null, place: null };
  let lastResult = null;

  function pickField(layer, info, concept, overrides, needNumeric) {
    const def = GARUD_AI_CONCEPTS[concept];
    const fixed = cfg.fieldOverrides[layer.title]?.[concept] || overrides[`field_${concept}`];
    if (fixed) {
      const f = findField(info, fixed);
      if (f) return { field: f };
    }
    let list = dataFields(info).filter(
      (f) =>
        def.field.test(`${f.name} ${f.alias || ""}`) &&
        !/_cd$|code|(^|_)id$|date|year|name|type|status/i.test(f.name)
    );
    if (needNumeric) list = list.filter(isNumeric);
    if (concept === "length" && !list.length) {
      list = (info.fields || []).filter((f) => def.field.test(f.name) && isNumeric(f));
    }
    if (!list.length) return { missing: true };
    if (list.length === 1) return { field: list[0] };
    return {
      ask: ask(
        `"${def.label}" ke liye ${layer.title} mein kai fields hain. Sahi field chunein:`,
        list.slice(0, 8).map((f) => ({ label: fieldLabel(f), set: { [`field_${concept}`]: f.name } }))
      )
    };
  }

  async function run(p) {
    let { layer, info } = p;
    const notes = [];
    const needsFloor = p.groupBy === "floor" || p.filters.some((f) => f.concept === "floor");
    if (
      needsFloor &&
      p.key === "Property MIS Info|Total MIS Properties" &&
      pickField(layer, info, "floor", p.overrides).missing &&
      byKey.has("Property Information|Property MIS Records")
    ) {
      layer = byKey.get("Property Information|Property MIS Records");
      info = await metadata(layer);
      notes.push("Floor field ke liye Property MIS Records table use hui.");
    }
    if (p.ignored.length) {
      notes.push(
        `Aapke kehne par yeh shabd chhode gaye: "${p.ignored.join(" ")}". Yeh filter jawab mein shamil NAHI hai.`
      );
    }

    if (p.op === "fields") {
      return {
        type: "fields",
        layer,
        info,
        fields: dataFields(info),
        place: p.place,
        areaFrom: p.areaFrom,
        area: placeLabel(p.place),
        notes
      };
    }

    const clauses = [];
    let spatial = {};
    const have = (n) => findField(info, n);

    if (p.place) {
      const pl = p.place;
      const need =
        pl.level === "district"
          ? [[cfg.fields.district, pl.district]]
          : pl.level === "ulb"
            ? [[cfg.fields.ulb, pl.code]]
            : [
                [cfg.fields.ulb, pl.code],
                [cfg.fields.ward, pl.ward]
              ];
      if (need.every(([n]) => have(n))) {
        for (const [n, v] of need) clauses.push(`${have(n).name}=${sqlValue(have(n), v)}`);
      } else {
        const geometry = info.geometryType ? await placeGeometry(pl) : null;
        if (!geometry) {
          return refuse(
            `${layer.title} mein ${need.map((n) => n[0]).join("/")} field nahi hai aur boundary se bhi filter nahi ho sakta.`
          );
        }
        spatial = {
          geometry: JSON.stringify(geometry),
          geometryType: "esriGeometryPolygon",
          inSR: "4326",
          spatialRel: "esriSpatialRelIntersects"
        };
        notes.push(
          "Is layer mein area code nahi hai, isliye boundary se spatial filter laga."
        );
      }
    }

    for (const f of p.filters) {
      const pick = pickField(layer, info, f.concept, p.overrides);
      if (pick.ask) return pick.ask;
      if (pick.missing) {
        return refuse(
          `${layer.title} mein ${GARUD_AI_CONCEPTS[f.concept].label} ka field nahi hai, isliye yeh filter nahi lag sakta.`
        );
      }
      const fld = pick.field;
      if (!isNumeric(fld)) {
        if (f.operator !== "=") {
          return refuse(
            `${fieldLabel(fld)} text field hai; "${f.operator}" comparison is par sahi nahi hoga.`
          );
        }
        const data = await query(layer, {
          where: "1=1",
          outFields: fld.name,
          returnDistinctValues: "true",
          returnGeometry: "false"
        });
        const values = (data.features || []).map((x) => x.attributes?.[fld.name]);
        if (!values.some((v) => String(v).trim() === String(f.value))) {
          return refuse(
            `${fieldLabel(fld)} mein "${f.value}" value nahi hai. Maujood values: ${values
              .filter((v) => v != null)
              .slice(0, 15)
              .join(", ")}`
          );
        }
      }
      clauses.push(`${fld.name} ${f.operator} ${sqlValue(fld, f.value)}`);
    }

    for (const v of p.valueFilters) clauses.push(`${v.field.name}=${sqlValue(v.field, v.value)}`);

    if (p.idValue) {
      const ids = dataFields(info).filter(
        (f) =>
          /prop(erty)?_?(id|no|code|uid)|^pid$|^upic/i.test(f.name) ||
          /property\s*(id|no|number)/i.test(f.alias || "")
      );
      const fld =
        ids.length === 1
          ? ids[0]
          : findField(info, p.overrides.idField || cfg.fieldOverrides[layer.title]?.id || "");
      if (!fld && ids.length > 1) {
        return ask(
          "Property ID kis field mein hai?",
          ids.map((f) => ({ label: fieldLabel(f), set: { idField: f.name } }))
        );
      }
      if (!fld) {
        return refuse(`${layer.title} mein Property ID ka field pehchana nahi gaya.`);
      }
      if (isNumeric(fld) && !/^\d+$/.test(p.idValue)) {
        return refuse(`${fieldLabel(fld)} sirf number leta hai.`);
      }
      clauses.push(`${fld.name}=${sqlValue(fld, p.idValue)}`);
      p.op = "list";
    }

    const where = clauses.length ? clauses.map((c) => `(${c})`).join(" AND ") : "1=1";
    const base = { where, ...spatial };
    const result = {
      type: "result",
      op: p.op,
      layer,
      info,
      where,
      spatial,
      place: p.place,
      area: placeLabel(p.place),
      areaFrom: p.areaFrom,
      notes,
      filters: p.filters
    };

    const countReq = query(layer, { ...base, returnCountOnly: "true" }).then((d) => {
      if (typeof d.count !== "number") throw new Error("Server ne count nahi diya.");
      return d.count;
    });

    let groupReq = null;
    if (p.groupBy) {
      let fld;
      if (p.groupBy === "floor") {
        const pick = pickField(layer, info, "floor", p.overrides);
        if (pick.ask) return pick.ask;
        fld = pick.field;
      } else {
        fld = have(cfg.fields[p.groupBy]);
      }
      if (p.groupBy === "ward" && !["ulb", "ward"].includes(p.place?.level)) {
        return refuse(
          "Ward wise ke liye ek ULB ka naam likhein. Alag-alag ULB mein ward number same hote hain."
        );
      }
      if (!fld) {
        return refuse(`${layer.title} mein ${p.groupBy}-wise breakdown ke liye field nahi hai.`);
      }
      const oid = oidName(info) || fld.name;
      groupReq = queryAll(layer, {
        ...base,
        groupByFieldsForStatistics: fld.name,
        orderByFields: fld.name,
        outStatistics: JSON.stringify([
          { statisticType: "count", onStatisticField: oid, outStatisticFieldName: "n" }
        ])
      }).then(async (rows) => {
        let labels = new Map();
        if (p.groupBy === "ulb" || p.groupBy === "district") {
          labels = new Map(
            (await gazetteer())
              .filter((x) => x.level === p.groupBy)
              .map((x) => [String(p.groupBy === "ulb" ? x.code : x.district), x.name])
          );
        }
        return rows.map((r) => {
          const a = r.attributes || {};
          const k = Object.keys(a).find((x) => x.toLowerCase() === fld.name.toLowerCase());
          const nk = Object.keys(a).find((x) => x.toLowerCase() === "n");
          const raw = a[k];
          return {
            value: raw,
            label: raw == null || String(raw).trim() === "" ? "Record nahi" : labels.get(String(raw)) || String(raw),
            count: Number(a[nk])
          };
        });
      });
      result.groupField = fld;
      result.groupBy = p.groupBy;
    }

    let statReq = null;
    if (["sum", "avg", "max", "min"].includes(p.op)) {
      const pick = pickField(layer, info, p.measure, p.overrides, true);
      if (pick.ask) return pick.ask;
      if (pick.missing) {
        return refuse(
          `${layer.title} mein ${GARUD_AI_CONCEPTS[p.measure].label} ka numeric field nahi hai.`
        );
      }
      const type = p.op;
      statReq = query(layer, {
        ...base,
        outStatistics: JSON.stringify([
          { statisticType: type, onStatisticField: pick.field.name, outStatisticFieldName: "v" },
          { statisticType: "count", onStatisticField: pick.field.name, outStatisticFieldName: "n" }
        ])
      }).then((d) => {
        const a = d.features?.[0]?.attributes || {};
        const get = (n) => a[Object.keys(a).find((k) => k.toLowerCase() === n)];
        return { field: pick.field, value: get("v") ?? null, filled: Number(get("n") || 0) };
      });
    }

    const [count, groups, stat] = await Promise.all([countReq, groupReq, statReq]);
    result.count = count;
    result.groups = groups;
    result.stat = stat;

    if (p.op === "list" && count > 0) {
      const fields = dataFields(info);
      const chosen = p.idValue
        ? fields
        : [...new Set([findField(info, info.displayField || ""), ...fields].filter(Boolean))].slice(
            0,
            6
          );
      const data = await query(layer, {
        ...base,
        outFields: chosen.map((f) => f.name).join(",") || "*",
        returnGeometry: "false",
        resultRecordCount: String(cfg.listLimit),
        ...(oidName(info) ? { orderByFields: oidName(info) } : {})
      });
      result.rows = (data.features || []).slice(0, cfg.listLimit).map((f) => f.attributes || {});
      result.columns = chosen;
    }

    result.verifyUrl = `${layer.url}/${layer.id}/query?${new URLSearchParams({
      where,
      returnCountOnly: "true",
      f: "html"
    })}`;
    memory = {
      topic: keyOf(layer) === "Property Information|Property MIS Records" ? p.key : keyOf(layer),
      place: p.place
    };
    lastResult = result;
    return result;
  }

  async function parseAndRun(question, overrides = {}) {
    const s = Sentence(tokenizeQuestion(question));
    s.eat("abhi tak", "ab tak", "till now");
    if (!s.list.length) return refuse("Sawal likhein.");

    const followUp =
      /(^|\s)(waha|wahan|wahaan|yahan|isme|usme|unme|inme|unmein|there|same|unka|inka|uska)(\s|$)|^(aur|and)\s/i.test(
        question.trim()
      ) || /वहां|वहाँ|इसमें|उसमें/.test(question);

    let idValue = null;
    const idIndex = s.list.findIndex(
      (w, i) => w === "id" && i > 0 && ["property", "sampatti"].includes(s.list[i - 1])
    );
    if (idIndex > -1) {
      const raw = String(question).match(
        /(?:\bid\b)\s*(?:no\.?|number)?\s*[:=#-]?\s*([A-Za-z0-9/_-]*\d[A-Za-z0-9/_-]*)/i
      )?.[1];
      if (raw) {
        idValue = raw;
        s.used[idIndex - 1] = s.used[idIndex] = true;
        const parts = tokenizeQuestion(raw);
        let k = idIndex + 1;
        while (["no", "number"].includes(s.list[k])) s.used[k++] = true;
        parts.forEach((_, j) => {
          s.used[k + j] = true;
        });
      }
    }

    let wardNo = null;
    for (let i = 0; i < s.list.length; i++) {
      if (s.list[i] !== "ward") continue;
      let j = i + 1;
      while (["no", "number", "kramank"].includes(s.list[j])) j++;
      if (/^\d+$/.test(s.list[j] || "") && !GARUD_AI_CONCEPTS.floor.words.includes(s.list[j + 1])) {
        wardNo = Number(s.list[j]);
        s.take({ start: i, end: j + 1 });
        break;
      }
    }

    let groupBy = null;
    for (const [word, kind] of [
      ["ward", "ward"],
      ["district", "district"],
      ["ulb", "ulb"],
      ["nagar nigam", "ulb"],
      ["floor", "floor"]
    ]) {
      for (const suffix of [
        "wise",
        "anusar",
        "ke hisab se",
        "ke anusar",
        "breakdown",
        "distribution"
      ]) {
        if (!groupBy && s.eat(`${word} ${suffix}`)) groupBy = kind;
      }
    }

    const phrases = [];
    for (const [group, title, list] of GARUD_AI_TOPICS) {
      if (byKey.has(`${group}|${title}`)) {
        for (const p of title === "Property" ? list : [...list, title]) {
          phrases.push({ p: norm(p), key: `${group}|${title}` });
        }
      }
    }
    for (const [p, titles] of Object.entries(GARUD_AI_VAGUE)) {
      phrases.push({
        p: norm(p),
        vague: titles.flatMap((t) => catalog.filter((l) => l.title === t).map(keyOf))
      });
    }
    phrases.sort((a, b) => b.p.split(" ").length - a.p.split(" ").length || b.p.length - a.p.length);

    const found = [];
    for (const item of phrases) {
      let span;
      while ((span = s.find(item.p))) {
        const same = phrases.filter((x) => x.p === item.p);
        found.push({
          span,
          phrase: item.p,
          keys: [...new Set(same.flatMap((x) => (x.key ? [x.key] : x.vague)))]
        });
        s.take(span);
      }
    }

    const wantsAll = s.eat(
      "poore madhya pradesh",
      "pure madhya pradesh",
      "poora madhya pradesh",
      "poore mp",
      "pure mp",
      "poora mp",
      "pura mp",
      "all mp",
      "madhya pradesh",
      "whole state"
    );
    const saidDistrict = s.list.includes("district");
    const saidUlb =
      s.list.includes("ulb") || /nagar (nigam|palika|parishad|panchayat)|municipal/.test(s.list.join(" "));
    const places = await gazetteer();
    const names = [...new Set(places.map((p) => p.key))].sort((a, b) => b.length - a.length);
    const mentioned = [];
    for (const name of names) {
      const span = s.find(name);
      if (span) {
        s.take(span);
        mentioned.push(name);
      }
    }
    if (mentioned.length > 1) {
      return refuse(
        `Sawal mein ek se zyada jagah hain (${mentioned.join(", ")}). Ek baar mein ek jagah poochhein.`
      );
    }

    let place = null;
    let areaFrom = "";
    if (mentioned.length) {
      let opts = places.filter((p) => p.key === mentioned[0]);
      if (saidDistrict && !saidUlb) opts = opts.filter((p) => p.level === "district");
      if (saidUlb && !saidDistrict) opts = opts.filter((p) => p.level === "ulb");
      if (wardNo !== null) opts = opts.filter((p) => p.level === "ulb");
      if (overrides.place) opts = places.filter((p) => placeId(p) === overrides.place);
      if (!opts.length) return refuse(`"${mentioned[0]}" boundary data mein nahi mila.`);
      if (opts.length > 1) {
        return ask(
          `"${opts[0].name}" se aapka kya matlab hai?`,
          opts.map((p) => ({ label: placeLabel(p), set: { place: placeId(p) } }))
        );
      }
      place = opts[0];
      areaFrom = "sawal se";
    }
    s.eat(
      "nagar nigam",
      "nagar palika parishad",
      "nagar palika",
      "nagar parishad",
      "nagar panchayat",
      "municipal corporation",
      "municipality",
      "district",
      "ulb"
    );

    if (!place && !wantsAll) {
      for (let i = 0; i < s.list.length; i++) {
        const w = s.list[i];
        if (s.used[i] || STOP.has(w) || w.length < 5) continue;
        const near = places.filter((p) => distance1(p.key, w));
        if (!near.length) continue;
        if (overrides.place) {
          const p = near.find((x) => placeId(x) === overrides.place);
          if (p) {
            place = p;
            areaFrom = "aapke chunav se";
            s.take({ start: i, end: i + 1 });
            break;
          }
        }
        return ask(
          `"${w}" naam ki jagah nahi mili. Kya aapka matlab yeh hai?`,
          near.slice(0, 5).map((p) => ({ label: placeLabel(p), set: { place: placeId(p) } }))
        );
      }
    }

    if (!place && !wantsAll) {
      const f = getFilters();
      if (followUp && memory.place) {
        place = memory.place;
        areaFrom = "pichhle sawal se";
      } else if (f.ulb || f.district) {
        place =
          places.find((p) =>
            f.ulb
              ? p.level === "ulb" && String(p.code) === String(f.ulb)
              : p.level === "district" && String(p.district) === String(f.district)
          ) || null;
        if (!place) return refuse("Dashboard filter mein chuni hui jagah boundary layer mein nahi mili.");
        areaFrom = "dashboard filter se";
        if (f.ulb && f.ward && wardNo === null && groupBy !== "ward") {
          wardNo = f.ward;
        }
      }
    }

    if (wardNo !== null && place?.level !== "ward") {
      if (!place && memory.place && !wantsAll) {
        place = memory.place;
        areaFrom = "pichhle sawal se";
      }
      if (!place || place.level !== "ulb") {
        return refuse(`Ward ${wardNo} kis ULB ka? ULB ka naam likhein ya filter mein chunein.`);
      }
      place = { ...place, level: "ward", ward: wardNo, ulbName: place.name };
    }

    let op = "count";
    if (s.eat("field", "attribute", "column", "kaun se field")) op = "fields";
    else if (s.eat("average", "avg", "ausat")) op = "avg";
    else if (s.eat("maximum value", "maximum", "highest", "sabse jyada", "sabse zyada", "largest")) op = "max";
    else if (s.eat("minimum value", "minimum", "lowest", "sabse kam", "smallest")) op = "min";
    else if (s.eat("sum", "yog", "jod")) op = "sum";
    if (s.eat("list", "suchi", "records list") && op === "count") op = "list";
    if (groupBy && (op === "max" || op === "min")) op = "count";

    const filters = [];
    const COMPARE = [
      ["gte", ">=", ["gte", "at least", "kam se kam", "minimum"]],
      ["lte", "<=", ["lte", "at most", "jyada se jyada"]],
      ["gt", ">", ["gt", "se jyada", "se zyada", "more than", "greater than", "above"]],
      ["lt", "<", ["lt", "se kam", "less than", "below", "under"]]
    ];
    const conceptWords = Object.entries(GARUD_AI_CONCEPTS)
      .flatMap(([c, d]) => d.words.map((w) => ({ c, w: norm(w).split(" ") })))
      .sort((a, b) => b.w.length - a.w.length);

    for (let i = 0; i < s.list.length; i++) {
      if (s.used[i] || !/^\d+(\.\d+)?$/.test(s.list[i])) continue;
      const hits = [];
      for (const { c, w } of conceptWords) {
        for (let k = Math.max(0, i - 4); k <= Math.min(s.list.length - w.length, i + 4); k++) {
          if (w.every((x, j) => !s.used[k + j] && s.list[k + j] === x)) {
            hits.push({ c, start: k, end: k + w.length, gap: k > i ? k - i : i - (k + w.length) + 1 });
          }
        }
      }
      hits.sort((a, b) => a.gap - b.gap || b.end - b.start - (a.end - a.start));
      if (!hits.length) continue;
      const hit = hits[0];
      let operator = "=";
      let lo = Math.min(i, hit.start) - 3;
      let hi = Math.max(i + 1, hit.end) + 3;
      outer: for (const [, sym, ws] of COMPARE) {
        for (const phrase of ws) {
          const span = s.find(norm(phrase));
          if (span && span.start >= lo && span.end <= hi) {
            s.take(span);
            operator = sym;
            break outer;
          }
        }
      }
      filters.push({ concept: hit.c, operator, value: Number(s.list[i]) });
      s.take({ start: i, end: i + 1 });
      s.take(hit);
    }

    let measure = null;
    for (const { c, w } of conceptWords) {
      const span = s.find(w);
      if (span) {
        measure = c;
        s.take(span);
        break;
      }
    }
    if (measure === "floor" && !filters.length && op === "count" && !groupBy) groupBy = "floor";
    if (op === "count" && measure && measure !== "floor" && !filters.some((f) => f.concept === measure)) {
      op = "sum";
    }
    if (overrides.measure) measure = overrides.measure;
    if (["sum", "avg", "max", "min"].includes(op) && !measure) {
      return ask(
        "Kis cheez ka hisab chahiye?",
        Object.entries(GARUD_AI_CONCEPTS).map(([c, d]) => ({ label: d.label, set: { measure: c } }))
      );
    }

    let key = overrides.topic || null;
    if (!key && found.length) {
      const generics = ["property", "ghar", "makan", "sampatti", "sampati", "house", "bhavan"].map(norm);
      let candidates = found.filter((f) => !(found.length > 1 && generics.includes(f.phrase)));
      if (!candidates.length) candidates = [found[0]];
      const specific = candidates.filter((f) => f.keys.length === 1);
      if (specific.length) candidates = specific;
      const keys = [...new Set(candidates.flatMap((f) => f.keys))];
      if (keys.length > 1) {
        return ask(
          "Kaunsa data chahiye?",
          keys.map((k) => ({
            label: `${byKey.get(k).title} — ${byKey.get(k).group}`,
            set: { topic: k }
          }))
        );
      }
      key = keys[0];
    }
    if (!key && idValue) {
      key = byKey.has("Property Information|Property MIS Records")
        ? "Property Information|Property MIS Records"
        : "Property MIS Info|Total MIS Properties";
    }
    if (!key && memory.topic && (followUp || mentioned.length || wardNo !== null || filters.length || groupBy)) {
      key = memory.topic;
    }
    if (!key && (filters.some((f) => f.concept === "floor") || groupBy === "floor")) {
      key = "Property MIS Info|Total MIS Properties";
    }
    if (!key || !byKey.has(key)) {
      return refuse(
        "Samajh nahi aaya ki kis data ke baare mein poochh rahe hain. Jaise: property, tax unpaid, road, talab, park, govt asset."
      );
    }

    const layer = byKey.get(key);
    const info = await metadata(layer);
    const leftover = s.leftover();
    if (leftover.length && !overrides.ignore) {
      return ask(
        `Sawal ka yeh hissa main samajh nahi paya: "${leftover.join(" ")}".`,
        [{ label: "In shabdon ko chhodkar jawab do", set: { ignore: true } }]
      );
    }

    return run({
      question,
      layer,
      info,
      key,
      place,
      areaFrom,
      op,
      groupBy,
      filters,
      valueFilters: [],
      measure,
      idValue,
      ignored: leftover,
      overrides
    });
  }

  return {
    catalog,
    ask: (q, overrides = {}) => parseAndRun(String(q || "").trim(), overrides),
    reset: () => {
      memory = { topic: null, place: null };
      lastResult = null;
    },
    last: () => lastResult
  };
}

/**
 * Formats a GARUD-AI engine result into clean HTML so the chatbot never displays [object Object].
 */
export function formatGarudResponseHtml(r) {
  if (!r || typeof r !== "object") {
    return `<div class="ai-result-extra">${escapeHtml(r || "Koi jawab nahi mila.")}</div>`;
  }
  const num = (v) => Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const table = (head, rows) =>
    `<div class="ai-table-wrap"><table class="ai-floor-table"><thead><tr>${head
      .map((h) => `<th>${escapeHtml(h)}</th>`)
      .join("")}</tr></thead><tbody>${rows
      .map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join("")}</tr>`)
      .join("")}</tbody></table></div>`;

  if (r.type === "refuse") {
    return `<div class="ai-result-extra">${escapeHtml(r.message)}</div>`;
  }
  if (r.type === "ask") {
    return `<div class="ai-result-extra">${escapeHtml(r.message)}</div>`;
  }
  if (r.type === "fields") {
    return `<section class="ai-result-card"><h3 class="ai-result-title">Fields · ${escapeHtml(
      r.layer.title
    )}</h3>${table(
      ["Field", "Type"],
      r.fields.map((f) => [
        escapeHtml(f.alias || f.name),
        escapeHtml(String(f.type).replace("esriFieldType", ""))
      ])
    )}</section>`;
  }

  const area = `${escapeHtml(r.area)}${r.areaFrom ? ` <small>(${escapeHtml(r.areaFrom)})</small>` : ""}`;
  const notes = (r.notes || []).map((n) => `<div class="ai-result-note">${escapeHtml(n)}</div>`).join("");
  let body = `<div class="ai-result-stat"><span>${
    r.filters?.length || r.place ? "Matching records" : "Total records"
  }</span><strong>${num(r.count)}</strong></div>`;

  if (r.stat) {
    const labelMap = { sum: "Kul yog", avg: "Ausat", max: "Sabse adhik", min: "Sabse kam" };
    body += `<div class="ai-result-stat"><span>${labelMap[r.op] || r.op} · ${escapeHtml(
      r.stat.field.alias || r.stat.field.name
    )}</span><strong>${r.stat.value === null ? "Data nahi" : num(r.stat.value)}</strong></div>`;
  }
  if (r.groups) {
    const rows = [...r.groups].sort((a, b) => b.count - a.count);
    body += table(
      [r.groupField?.alias || r.groupField?.name || "Group", "Count"],
      rows.slice(0, 50).map((g) => [escapeHtml(g.label), num(g.count)])
    );
  }
  if (r.rows) {
    body += table(
      r.columns.map((f) => f.alias || f.name),
      r.rows.map((row) => r.columns.map((f) => escapeHtml(row[f.name] ?? "—")))
    );
  }
  if (r.count === 0) {
    body += `<div class="ai-result-note">Is filter par service mein 0 record hain.</div>`;
  }

  return `<section class="ai-result-card">
    <h3 class="ai-result-title">${escapeHtml(r.layer.title)}</h3>
    <div class="ai-result-meta"><i class="fa-solid fa-location-dot"></i><span>Area: ${area}</span></div>
    ${body}
    ${notes}
    <div class="ai-result-meta"><i class="fa-solid fa-layer-group"></i><span>Source: ${escapeHtml(
      r.layer.group
    )} · ${escapeHtml(r.layer.title)}</span></div>
  </section>`;
}
