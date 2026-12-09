const stripSlash = (url) => String(url || "").replace(/\/+$/, "");

// Base origins loaded from .env
export const GIS_PRIMARY_BASE_URL = stripSlash(
  import.meta.env.VITE_GIS_PRIMARY_BASE_URL || "https://mpurbangis.in"
);

export const GIS_SECONDARY_BASE_URL = stripSlash(
  import.meta.env.VITE_GIS_SECONDARY_BASE_URL || "https://urbangis.mp.gov.in"
);

export const GIS_SERVICE_FOLDER = "temp_n";

export const GIS_PRIMARY_SERVICES = `${GIS_PRIMARY_BASE_URL}/server/rest/services/${GIS_SERVICE_FOLDER}`;
export const GIS_SECONDARY_SERVICES = `${GIS_SECONDARY_BASE_URL}/server/rest/services/${GIS_SERVICE_FOLDER}`;

// GIS MapServer / ImageServer endpoints
export const GIS_ENDPOINTS = {
  PRIMARY: {
    URBANGIS_TEMP: `${GIS_PRIMARY_SERVICES}/urbangis_temp/MapServer`,
    PROPERTY_INFO: `${GIS_PRIMARY_SERVICES}/property_info/MapServer`,
    TAX_EVALUATION: `${GIS_PRIMARY_SERVICES}/tax_evaluation/MapServer`,
    VW_PROPERTY_TAXINFO: `${GIS_PRIMARY_SERVICES}/vw_property_taxinfo/MapServer`,
    ABPAS_PROPERTY_MVIEW: `${GIS_PRIMARY_SERVICES}/abpas_property_mview/MapServer`,
    PROPERTY_CHANGE_DETECTION: `${GIS_PRIMARY_SERVICES}/property_change_detection/MapServer`,
    AAI_CCZM_GRID: `${GIS_PRIMARY_SERVICES}/aai_cczm_grid/MapServer`,
    MONUMENTS_SITE_DATA: `${GIS_PRIMARY_SERVICES}/monuments_site_data/MapServer`,
    MP_HOUSING_BOARD_COLONY: `${GIS_PRIMARY_SERVICES}/mp_housing_board_colony/MapServer`,
    DEVELOPMENT_AUTHORITIES_COLONY: `${GIS_PRIMARY_SERVICES}/development_autorities_colony/MapServer`,
    WATERSUPPLY_PROJECT: `${GIS_PRIMARY_SERVICES}/watersupply_project/MapServer`,
    SEWERAGE_PROJECT: `${GIS_PRIMARY_SERVICES}/sewerage_project/MapServer`,
    STORMWATER_PROJECT_DATA: `${GIS_PRIMARY_SERVICES}/stormwater_project_data/MapServer`,
    MASTER_PLAN: `${GIS_PRIMARY_SERVICES}/master_plan/MapServer`,
    SAMPDA_GUIDELINE: `${GIS_PRIMARY_SERVICES}/sampda_guideline/MapServer`,
    GOVT_ASSETS_MIS: `${GIS_PRIMARY_SERVICES}/govt_assets_mis/MapServer`,
    SBM_DATA: `${GIS_PRIMARY_SERVICES}/sbm_data/MapServer`,
    AMRUT_SCHEME: `${GIS_PRIMARY_SERVICES}/amrut_scheme/MapServer`,
    MP_LULC_CHANGE: `${GIS_PRIMARY_SERVICES}/mp_lulc_change/MapServer`,
    LAND_SUITABILITY: `${GIS_PRIMARY_SERVICES}/land_suitability/MapServer`,
    GIM_CITY_FOREST: `${GIS_PRIMARY_SERVICES}/gim_city_forest/MapServer`,
    INDUSTRIAL_AREA_LOCATION: `${GIS_PRIMARY_SERVICES}/industrial_area_location/MapServer`,
    WETLAND_DATA: `${GIS_PRIMARY_SERVICES}/wetland_data/MapServer`
  },
  SECONDARY: {
    URBANGIS_BASEMAP: `${GIS_SECONDARY_SERVICES}/urbangis_basemap/MapServer`,
    NEW_IDENTIFIED_COLONIES: `${GIS_SECONDARY_SERVICES}/new_identified_colonies/MapServer`,
    WATER_LEVEL_FLOOD: `${GIS_SECONDARY_SERVICES}/water_level_flood/MapServer`,
    RWL_PROPERTY_BUILDING_DATA: `${GIS_SECONDARY_SERVICES}/rwl_property_building_data/MapServer/1`,
    AAI_CCZM_GRID: `${GIS_SECONDARY_SERVICES}/aai_cczm_grid/MapServer`,
    MP_HOUSING_BOARD_COLONY: `${GIS_SECONDARY_SERVICES}/mp_housing_board_colony/MapServer`,
    MONUMENTS_SITE_DATA: `${GIS_SECONDARY_SERVICES}/monuments_site_data/MapServer`,
    DEVELOPMENT_AUTHORITIES_COLONY: `${GIS_SECONDARY_SERVICES}/development_autorities_colony/MapServer`,
    SIMHASTH_PROPOSED_PROJECTS: `${GIS_SECONDARY_SERVICES}/simhasth_proposed_projects/MapServer`,
    SMARTCITY_ABD_AREA: `${GIS_SECONDARY_SERVICES}/smartcity_abd_area/MapServer`,
    MASTER_PLAN_GREENAREA: `${GIS_SECONDARY_SERVICES}/master_plan_greenarea/MapServer`,
    MP_DEM_UTM43: `${GIS_SECONDARY_SERVICES}/mp_dem_utm43/ImageServer`,
    VIEW_MIS_DATA: `${GIS_SECONDARY_SERVICES}/view_mis_data/MapServer`
  }
};

// Application API & asset endpoints
export const API_ENDPOINTS = {
  ARCGIS_ADMIN_BOUNDARY_SERVICE: GIS_ENDPOINTS.PRIMARY.URBANGIS_TEMP,
  ARCGIS_PROPERTY_IMAGE: `${GIS_SECONDARY_BASE_URL}/api/DownloadImage`,
  SCADA_WTP_DATA: `${GIS_SECONDARY_BASE_URL}/api/Station_Data/GetScadaWTPDataNEW`,
  FLOOD_WATER_LEVEL: GIS_ENDPOINTS.SECONDARY.WATER_LEVEL_FLOOD,
  FLOOD_BUILDING_DATA: GIS_ENDPOINTS.SECONDARY.RWL_PROPERTY_BUILDING_DATA,
  PROPERTY_CHANGE_DETECTION: GIS_ENDPOINTS.PRIMARY.PROPERTY_CHANGE_DETECTION,
  GARUD_AI_BASE: "/api/garud-ai",
  AUTH_API_URL: "",
  EARTH_TEXTURE_URL:
    "https://raw.githubusercontent.com/turban/webgl-earth/master/images/2_no_clouds_4k.jpg"
};

export const ADMIN_LAYER_IDS = {
  STATE: 1,
  DIVISION: 2,
  DISTRICT: 3,
  ULB: 94,
  WARD: 95
};

export const GIS_LAYERS = [

    // =====================================================

    // ADMINISTRATIVE BOUNDARIES

    // =====================================================

    {

        title: "Administrative Boundaries",

        url: GIS_ENDPOINTS.PRIMARY.URBANGIS_TEMP,

        layers: [

            { id: 1, title: "MP State" },

            { id: 2, title: "MP Division" },

            { id: 3, title: "MP District", visible: true },

            { id: 94, title: "MP ULB", visible: true, popupEnabled: true },

            { id: 95, title: "MP Ward", popupEnabled: true },

    {

      id: 5, // Municipal Area

	  title: "Uploaded ULBs",

      visible: false,

      renderer: {

        type: "simple",

        symbol: {

          type: "simple-fill",

          color: [0, 0, 0, 0], // transparent fill

          outline: {

            color: [0, 255, 0, 1], // Green

            width: 2

          }

        }

      }

    },

    {

      id: 7, // Municipal Ward

	  title: "Uploaded Wards",

      visible: false,

      renderer: {

        type: "simple",

        symbol: {

          type: "simple-fill",

          color: [0, 0, 0, 0], // transparent fill

          outline: {

            color: [0, 0, 255, 1], // Blue

            width: 1.5

          }

        }

      }

    }

        ]

    },

    // =====================================================

    // PROPERTY

    // =====================================================

    {

        title: "Properties",

        url: GIS_ENDPOINTS.PRIMARY.URBANGIS_TEMP,

        layers: [

            { id: 14, title: "Property" },

            { id: 15, title: "Building Footprint" },

            { id: 16, title: "Builtup Area" },

            { id: 17, title: "Slum Area" },

            { id: 39, title: "Industrial Area" }

        ]

    },

    {

        title: "Property MIS Info",

        url: GIS_ENDPOINTS.PRIMARY.PROPERTY_INFO,

        layers: [

            { id: 1, title: "Total MIS Properties" },

            { id: 2, title: "Residential Properties", popupEnabled: true},

            { id: 3, title: "Commercial Properties" },

            { id: 4, title: "Mix Use Properties" },

            { id: 5, title: "Govt Use Properties" }

        ]

    },

	{

        title: "Property Tax Assessment",

        url: GIS_ENDPOINTS.PRIMARY.TAX_EVALUATION,

        layers: [

            { id: 1, title: "Total Properties Evaluated" },

            { id: 2, title: "Assessed Properties" },

            { id: 3, title: "Unassessed Properties" },

            { id: 4, title: "Under Assessed Properties" },

        ]

    },

	{

        title: "Property Tax Status",

        url: GIS_ENDPOINTS.PRIMARY.VW_PROPERTY_TAXINFO,

        layers: [

            { id: 1, title: "Total Properties Tax Info" },

            { id: 2, title: "Tax Paid Properties" },

            { id: 3, title: "Tax Unpaid Properties" },

            { id: 4, title: "Not Registered Properties in ENP" },

			{ id: 5, title: "Negative Arrear Properties" }

        ]

    },

	{

        title: "Property ABPASS Status",

        url: GIS_ENDPOINTS.PRIMARY.ABPAS_PROPERTY_MVIEW,

        layers: [

            { id: 1, title: "Total Properties ABPASS Info" },

            { id: 2, title: "Difference in Builtup Area" },

            { id: 3, title: "Difference in Plot Area" },

            { id: 4, title: "Difference in Floor Status" },

			{ id: 5, title: "Difference in Landuse Status" }

        ]

    },

	{

        title: "New Property Identification",

        url: GIS_ENDPOINTS.PRIMARY.PROPERTY_CHANGE_DETECTION,

        layers: [

            { id: 14, title: "Total New/Surveyed Properties" },

            { id: 1401, title: "Surveyed Properties" },

            { id: 1402, title: "New Properties" }
 
        ]

    },

    // =====================================================

    // GREEN SPACE

    // =====================================================

    {

        title: "Green Space",

        url: GIS_ENDPOINTS.PRIMARY.URBANGIS_TEMP,

        layers: [

            { id: 30, title: "Agricultural Area" },

            { id: 32, title: "Forest" },

            { id: 33, title: "Vacant Lands" },

            { id: 34, title: "Waste Lands" },

            { id: 36, title: "Open Land" },

            { id: 38, title: "Playground" },

            { id: 41, title: "Plantation" },

            { id: 42, title: "Orchyard" },

            { id: 43, title: "Park" }

        ]

    },

    // =====================================================

    // TRANSPORTATION

    // =====================================================

    {

        title: "Transportation",

        url: GIS_ENDPOINTS.PRIMARY.URBANGIS_TEMP,

        layers: [

            { id: 45, title: "Roads" },

            { id: 46, title: "Road Area" },

            { id: 56, title: "Railway" },

            { id: 57, title: "Railway Area" },

            { id: 58, title: "Railway Property" },

            { id: 59, title: "Railway Station" },

            { id: 61, title: "Aircraft Road" },

            { id: 62, title: "Airport" },

            { id: 63, title: "Helipad" },

            { id: 64, title: "Busstand" }

        ]

    },

    // =====================================================

    // WATER BODIES

    // =====================================================

    {

        title: "Water Bodies",

        url: GIS_ENDPOINTS.PRIMARY.URBANGIS_TEMP,

        layers: [

            { id: 69, title: "Rivers" },

            { id: 70, title: "Drainage or Nala" },

            { id: 75, title: "Lake / Pond / Reservoir" }

        ]

    },

    // =====================================================

    // LANDMARKS

    // =====================================================

    {

        title: "Landmarks",

        url: GIS_ENDPOINTS.PRIMARY.URBANGIS_TEMP,

        layers: [

            { id: 79, title: "Important Landmarks" }

        ]

    },

    // =====================================================

    // AAI CCZM GRID

    // =====================================================

    {

        title: "AAI CCZM Grid",

        url: GIS_ENDPOINTS.PRIMARY.AAI_CCZM_GRID,

        layers: [

            { id: 1, title: "AAI CCZM Grid" }

        ]

    },

    // =====================================================

    // MONUMENTS

    // =====================================================

    {

        title: "Monuments",

        url: GIS_ENDPOINTS.PRIMARY.MONUMENTS_SITE_DATA,

        layers: [

            { id: 1, title: "Monument Site" },

            { id: 2, title: "Monument Area" },

            { id: 3, title: "Protected Zone (0-100 M)" },

            { id: 4, title: "Regulated Zone (100-300 M)" }

        ]

    },

    // =====================================================

    // HOUSING BOARD

    // =====================================================

    {

        title: "Housing Board",

        url: GIS_ENDPOINTS.PRIMARY.MP_HOUSING_BOARD_COLONY,

        layers: [

            { id: 1, title: "Housing Board" }

        ]

    },

    // =====================================================

    // DEVELOPMENT AUTHORITIES

    // =====================================================

    {

        title: "Development Authorities",

        url: GIS_ENDPOINTS.PRIMARY.DEVELOPMENT_AUTHORITIES_COLONY,

        layers: [

            { id: 1, title: "Development Authorities" }

        ]

    },

    // =====================================================

    // WATER SUPPLY

    // =====================================================

    {

        title: "Water Supply",

        url: GIS_ENDPOINTS.PRIMARY.WATERSUPPLY_PROJECT,

        layers: [

            { id: 1, title: "WTP" },

            { id: 2, title: "Intake Well" },

            { id: 3, title: "OHT" },

            { id: 4, title: "Junction" },

            { id: 5, title: "RWPM" },

            { id: 6, title: "CWPM" },

            { id: 7, title: "Distribution Line" }

        ]

    },
	
    {

        title: "Water Supply MPUADD",

        url: GIS_ENDPOINTS.PRIMARY.WATERSUPPLY_PROJECT,

        layers: [

            { id: 201, title: "WTP" },

            { id: 202, title: "Intake Well" },

            { id: 203, title: "OHT" },

            { id: 204, title: "Junction" },

            { id: 205, title: "RWPM" },

            { id: 206, title: "CWPM" },

            { id: 207, title: "Distribution Line" }

        ]

    },
	
    {

        title: "Water Supply MPUDC",

        url: GIS_ENDPOINTS.PRIMARY.WATERSUPPLY_PROJECT,

        layers: [

            { id: 301, title: "WTP" },

            { id: 302, title: "Intake Well" },

            { id: 303, title: "OHT" },

            { id: 304, title: "Junction" },

            { id: 305, title: "RWPM" },

            { id: 306, title: "CWPM" },

            { id: 307, title: "Distribution Line" }

        ]

    },

    // =====================================================

    // SEWERAGE

    // =====================================================

    {

        title: "Sewerage",

        url: GIS_ENDPOINTS.PRIMARY.SEWERAGE_PROJECT,

        layers: [

            { id: 1, title: "STP" },

            { id: 2, title: "MPS" },

            { id: 3, title: "IPS" },

            { id: 4, title: "Manhole" },

            { id: 5, title: "Sewer Line" }

        ]

    },
	
    {

        title: "Sewerage MPUADD",

        url: GIS_ENDPOINTS.PRIMARY.SEWERAGE_PROJECT,

        layers: [

            { id: 201, title: "STP" },

            { id: 202, title: "MPS" },

            { id: 203, title: "IPS" },

            { id: 204, title: "Manhole" },

            { id: 205, title: "Sewer Line" }

        ]

    },
	
    {

        title: "Sewerage MPUDC",

        url: GIS_ENDPOINTS.PRIMARY.SEWERAGE_PROJECT,

        layers: [

            { id: 301, title: "STP" },

            { id: 302, title: "MPS" },

            { id: 303, title: "IPS" },

            { id: 304, title: "Manhole" },

            { id: 305, title: "Sewer Line" }

        ]

    },

    // =====================================================

    // STORM WATER

    // =====================================================

    {

        title: "Storm Water",

        url: GIS_ENDPOINTS.PRIMARY.STORMWATER_PROJECT_DATA,

        layers: [

            { id: 1, title: "Storm Water Drainage Line" }

        ]

    },

    // =====================================================

    // MASTER PLAN

    // =====================================================

    {

        title: "Master Plan",

        url: GIS_ENDPOINTS.PRIMARY.MASTER_PLAN,

        layers: [

            { id: 1, title: "Planning Area" },

            { id: 2, title: "Master Plan Village Boundary" },

            { id: 3, title: "Master Plan" }

        ]

    },

    // =====================================================

    // SAMPDA GUIDELINE

    // =====================================================

    {

        title: "Sampda Guideline",

        url: GIS_ENDPOINTS.PRIMARY.SAMPDA_GUIDELINE,

        layers: [

            { id: 1, title: "Sampda Guideline 2025-26" }

        ]

    },

    // =====================================================

    // GOVERNMENT ASSETS

    // =====================================================

    {

        title: "Government Assets",

        url: GIS_ENDPOINTS.PRIMARY.GOVT_ASSETS_MIS,

        layers: [

            { id: 1, title: "All Govt Assets" },

            { id: 2, title: "Central Govt Assets" },

            { id: 3, title: "State Govt Assets" },

            { id: 4, title: "Municipal Govt Assets" }

        ]

    },

    // =====================================================

    // SBM

    // =====================================================

    {

        title: "SBM",

        url: GIS_ENDPOINTS.PRIMARY.SBM_DATA,

        layers: [

            { id: 1, title: "All Processing Plant" },

            { id: 11, title: "Bio Methanation" },

            { id: 12, title: "C&D Waste Processing Facility" },

            { id: 13, title: "FSTP" },

            { id: 14, title: "MRF" },

            { id: 15, title: "STP" },

            { id: 16, title: "Waste To Compost" },

            { id: 17, title: "Waste To Energy" },

            { id: 2, title: "Dump Site" },

            { id: 3, title: "Landfill" }

        ]

    },

    // =====================================================

    // AMRUT 2.0

    // =====================================================

    {

        title: "AMRUT 2.0",

        url: GIS_ENDPOINTS.PRIMARY.AMRUT_SCHEME,

        layers: [

            { id: 1, title: "Green Space Development" },

            { id: 2, title: "Waterbody Rejuvenation" }

        ]

    },

    // =====================================================

    // LAND USE

    // =====================================================

    {

        title: "Land Use",

        url: GIS_ENDPOINTS.PRIMARY.MP_LULC_CHANGE,

        layers: [

            { id: 6, title: "Landuse 2022" },

            { id: 8, title: "Landuse 2024" }

        ]

    },

    // =====================================================

    // LAND SUITABILITY

    // =====================================================

    {

        title: "Land Suitability",

        url: GIS_ENDPOINTS.PRIMARY.LAND_SUITABILITY,

        layers: [

            { id: 2, title: "For Conservation" },

            { id: 3, title: "For Plantation" }

        ]

    },

    // =====================================================

    // GIM City Forest

    // =====================================================	
	{

        title: "GIM City Forest",

        url: GIS_ENDPOINTS.PRIMARY.GIM_CITY_FOREST,

        layers: [

            { id: 1, title: "City Forest" },


        ]

    },

    // =====================================================

    // Industrial Area Location

    // =====================================================	
	{

        title: "Industrial Area Location",

        url: GIS_ENDPOINTS.PRIMARY.INDUSTRIAL_AREA_LOCATION,

        layers: [

            { id: 1, title: "Industrial Area Location" },


        ]

    },
	
    // =====================================================

    // Wetland Data

    // =====================================================	
	{

        title: "Wetland Data",

        url: GIS_ENDPOINTS.PRIMARY.WETLAND_DATA,

        layers: [

            { id: 1, title: "Wetlands" },


        ]

    },

    // =====================================================

    // BASE MAP

    // =====================================================

    {

        title: "Base Map",

        url: GIS_ENDPOINTS.SECONDARY.URBANGIS_BASEMAP,

        layers: [

            { id: 15, title: "Building Footprint" },

            { id: 45, title: "Roads" },

            { id: 56, title: "Railway" },

            { id: 75, title: "Lake / Pond / Reservoir" },

            { id: 79, title: "Important Landmarks" }

        ]

    },
    // =====================================================

    // new identified colonies

    // 	
	{

        title: "Identified Colonies",

        url: GIS_ENDPOINTS.SECONDARY.NEW_IDENTIFIED_COLONIES,

        layers: [

            { id: 1, title: "New Identified Colonies" },


        ]

    }
	


];


// Shared ABPAS land scrutiny endpoints. The standalone analysis page uses these
// canonical service paths; its origin can differ from the dashboard host.
export const LAND_SCRUTINY_SERVICES = {
    aai: { url: GIS_ENDPOINTS.SECONDARY.AAI_CCZM_GRID, id: 1, title: "AAI CCZM Grid" },
    housingBoard: { url: GIS_ENDPOINTS.SECONDARY.MP_HOUSING_BOARD_COLONY, id: 1, title: "Housing Board" },
    asi: { url: GIS_ENDPOINTS.SECONDARY.MONUMENTS_SITE_DATA, id: 5, title: "Monuments" },
    development: { url: GIS_ENDPOINTS.SECONDARY.DEVELOPMENT_AUTHORITIES_COLONY, id: 1, title: "Development Authorities" },
    simhasth: { url: GIS_ENDPOINTS.SECONDARY.SIMHASTH_PROPOSED_PROJECTS, id: 2, title: "Simhasth" },
    smartcity: { url: GIS_ENDPOINTS.SECONDARY.SMARTCITY_ABD_AREA, id: 1, title: "Smart City ABD" },
    green: { url: GIS_ENDPOINTS.SECONDARY.MASTER_PLAN_GREENAREA, id: 1, title: "Master Plan Green Area" },
    dem: { url: GIS_ENDPOINTS.SECONDARY.MP_DEM_UTM43, title: "MP DEM UTM 43" }
};
// Property Explorer uses this configuration so its query layers remain
// centralised with the rest of the GIS service definitions.
export const PROPERTY_EXPLORER_LAYERS = {
    parcel: { group: "Properties", id: 14 },
    search: { group: "Property MIS Info", id: 1 },
    mis: { url: GIS_ENDPOINTS.SECONDARY.VIEW_MIS_DATA, id: 97 },
    tax: { group: "Property Tax Status", id: 1 },
    evaluation: { group: "Property Tax Assessment", id: 1 },
    abpas: { group: "Property ABPASS Status", id: 1 },
    masterplan: { group: "Master Plan", id: 3 }
};
 




