import { Link } from "react-router-dom";
import EarthGlobe from "../components/common/EarthGlobe";
import GarudChatbot from "../components/features/GarudChatbot";
import { ROUTES } from "../constants/routes";
import { useAppDispatch } from "../lib/redux/hooks";
import { setChatOpen } from "../lib/redux/slices/uiSlice";

export default function HomePage() {
  const dispatch = useAppDispatch();

  return (
    <div className="garud-home-shell bg-grid-pattern relative">
      {/* Header Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-slate-800/80">
        <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 flex items-center justify-center px-1 py-1">
              <img
                src="/garud_logo.png"
                alt="GARUD MP"
                className="h-12 w-auto max-w-[260px] object-contain block"
                width={260}
                height={48}
              />
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-300">
            <a href="#portals" className="hover:text-blue-400 transition-colors">
              Login Portals
            </a>
            <a href="#gis-data" className="hover:text-blue-400 transition-colors">
              GIS Layers
            </a>
            <a href="#about" className="hover:text-blue-400 transition-colors">
              About the Portal
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to={`${ROUTES.LOGIN}?portal=garud`}
              className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg shadow-lg shadow-blue-600/30 hover:from-blue-500 hover:to-indigo-500 transition-all border border-blue-400/30"
            >
              <i className="fa-solid fa-right-to-bracket mr-2" /> Portal Access
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="min-h-screen pt-28 pb-16 relative flex items-center overflow-hidden">
        <div className="absolute top-1/4 left-10 w-[500px] h-[500px] bg-blue-600/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-10 right-1/4 w-[500px] h-[500px] bg-cyan-500/15 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 z-10 space-y-6">
            <div className="dept-highlight inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold tracking-wide">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-200 dept-live-dot" />
              Madhya Pradesh Urban Development &amp; Housing Dept.
            </div>

            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight text-white">
              Next-Gen{" "}
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 glow-text">
                Urban GIS
              </span>{" "}
              Intelligence
            </h2>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed font-normal">
              Integrated Spatial Analytics Platform for Master Plan Monitoring, Property MIS, Tax
              Assessment, AAI CCZM Height Grids, Water SCADA, AMRUT 2.0, and Building Permission
              Scrutiny.
            </p>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800">
              <div>
                <div className="text-2xl font-extrabold text-blue-400">413+</div>
                <div className="text-xs text-slate-400 font-medium">Urban Local Bodies</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-cyan-400">79+</div>
                <div className="text-xs text-slate-400 font-medium">Integrated GIS Layers</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-indigo-400">100%</div>
                <div className="text-xs text-slate-400 font-medium">Digital Master Plan</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-2">
              <a
                href="#portals"
                className="px-6 py-3.5 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/30 flex items-center gap-2 transition-all"
              >
                <i className="fa-solid fa-lock" /> Login to Portals
              </a>
              <button
                id="heroAiAssistant"
                type="button"
                onClick={() => dispatch(setChatOpen(true))}
                className="px-6 py-3.5 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/30 flex items-center gap-2 transition-all"
              >
                <i className="fa-solid fa-robot" /> Ask GARUD AI
              </button>
              <a
                href="#gis-data"
                className="px-6 py-3.5 rounded-xl font-bold text-sm glass-card hover:bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-2 transition-all"
              >
                <i className="fa-solid fa-layer-group text-blue-400" /> Explore Datasets
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 h-[600px] relative w-full flex items-center justify-center overflow-visible">
            <EarthGlobe />
          </div>
        </div>
      </section>

      {/* Dedicated Portals Section */}
      <section id="portals" className="py-20 relative bg-slate-950/60 border-t border-slate-800">
        <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/20">
              Authorized Access
            </span>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
              Centralized Governance Portals
            </h3>
            <p className="text-slate-400 text-sm">
              Select your authorized portal to access spatial datasets, property analytics, and
              land scrutiny tools.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="glass-card rounded-2xl p-8 relative flex flex-col justify-between border-t-4 border-t-blue-500">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 text-2xl">
                    <i className="fa-solid fa-map-location-dot" />
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    ONLINE
                  </span>
                </div>
                <h4 className="text-2xl font-bold text-white mb-2">GARUD MP</h4>
                <p className="text-slate-400 text-xs leading-relaxed mb-6">
                  Urban Data Analytics Center with GIS Map Viewer, Layer Controls, Master Plan &amp;
                  SCADA Monitoring Tools.
                </p>
                <ul className="text-xs text-slate-300 space-y-2.5 mb-8">
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-blue-400 text-[10px]" />{" "}
                    Administrative GIS Boundaries
                  </li>
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-blue-400 text-[10px]" /> SCADA
                    Water &amp; Sewerage Integration
                  </li>
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-blue-400 text-[10px]" /> Real-Time
                    AI Query Assistance
                  </li>
                </ul>
              </div>
              <Link
                to={`${ROUTES.LOGIN}?portal=garud`}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider text-center transition-all shadow-lg shadow-blue-600/20 block"
              >
                Login to GARUD MP <i className="fa-solid fa-arrow-right ml-1" />
              </Link>
            </div>

            <div className="glass-card rounded-2xl p-8 relative flex flex-col justify-between border-t-4 border-t-cyan-500">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 text-2xl">
                    <i className="fa-solid fa-building-circle-check" />
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    ONLINE
                  </span>
                </div>
                <h4 className="text-2xl font-bold text-white mb-2">UGPIN Portal</h4>
                <p className="text-slate-400 text-xs leading-relaxed mb-6">
                  Urban Growth &amp; Property Identification System for Property MIS, Tax Evaluations
                  &amp; Unassessed Property Explorer.
                </p>
                <ul className="text-xs text-slate-300 space-y-2.5 mb-8">
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-cyan-400 text-[10px]" /> Property
                    Tax Status &amp; Assessment
                  </li>
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-cyan-400 text-[10px]" /> ABPAS
                    Comparison &amp; Change Detection
                  </li>
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-cyan-400 text-[10px]" />{" "}
                    E-Nagarpalika ID Search
                  </li>
                </ul>
              </div>
              <Link
                to={`${ROUTES.LOGIN}?portal=ugpin`}
                className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs uppercase tracking-wider text-center transition-all shadow-lg shadow-cyan-600/20 block"
              >
                Login to UGPIN <i className="fa-solid fa-arrow-right ml-1" />
              </Link>
            </div>

            <div className="glass-card rounded-2xl p-8 relative flex flex-col justify-between border-t-4 border-t-emerald-500">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-2xl">
                    <i className="fa-solid fa-tree-city" />
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    ONLINE
                  </span>
                </div>
                <h4 className="text-2xl font-bold text-white mb-2">GREEN DEC Portal</h4>
                <p className="text-slate-400 text-xs leading-relaxed mb-6">
                  Development Environmental Clearance &amp; Building Permission Portal for AAI CCZM
                  Grids, Green Spaces &amp; Monuments.
                </p>
                <ul className="text-xs text-slate-300 space-y-2.5 mb-8">
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-emerald-400 text-[10px]" /> AAI
                    Height Scrutiny &amp; Building NOC
                  </li>
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-emerald-400 text-[10px]" /> AMRUT
                    2.0 Green Space Rejuvenation
                  </li>
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-emerald-400 text-[10px]" /> Monument
                    Regulated &amp; Protected Zones
                  </li>
                </ul>
              </div>
              <Link
                to={`${ROUTES.LOGIN}?portal=greendec`}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider text-center transition-all shadow-lg shadow-emerald-600/20 block"
              >
                Login to GREEN DEC <i className="fa-solid fa-arrow-right ml-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* About GARUD Portal */}
      <section
        id="about"
        className="py-20 relative bg-slate-900/50 border-y border-slate-800 overflow-hidden"
      >
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-400 bg-blue-500/10 px-3 py-1.5 rounded-full border border-blue-500/20 inline-flex">
                About the Portal
              </span>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                One Geospatial Platform for{" "}
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400">
                  Smarter Urban Governance
                </span>
              </h3>
              <p className="text-slate-300 text-sm sm:text-base leading-7">
                GARUD (GIS and AI for Revenue Augmentation and Urban Development) is a centralized
                GIS-based Urban Data Analytics Centre developed for the Directorate of Urban
                Administration and Development, Government of Madhya Pradesh.
              </p>
              <p className="text-slate-400 text-sm leading-7">
                The platform brings together spatial and non-spatial information from Urban Local
                Bodies and multiple departments. It provides a common geospatial environment to
                visualize, integrate and analyse urban datasets, supporting evidence-based
                planning, monitoring and decision-making.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <span className="px-3 py-2 rounded-lg text-xs font-semibold text-blue-300 bg-blue-500/10 border border-blue-500/20">
                  <i className="fa-solid fa-map mr-2" />
                  GIS-enabled
                </span>
                <span className="px-3 py-2 rounded-lg text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/20">
                  <i className="fa-solid fa-brain mr-2" />
                  AI-enabled
                </span>
                <span className="px-3 py-2 rounded-lg text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20">
                  <i className="fa-solid fa-city mr-2" />
                  ULB-focused
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-7">
              <div className="grid grid-cols-3 gap-3 sm:gap-5">
                <div className="glass-card rounded-2xl p-4 sm:p-5 text-center">
                  <div className="text-2xl sm:text-3xl font-extrabold text-blue-400">413</div>
                  <div className="text-[10px] sm:text-xs text-slate-400 mt-2 leading-5">
                    ULB Base Maps
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-4 sm:p-5 text-center">
                  <div className="text-2xl sm:text-3xl font-extrabold text-cyan-400">79</div>
                  <div className="text-[10px] sm:text-xs text-slate-400 mt-2 leading-5">
                    Integrated GIS Layers
                  </div>
                </div>
                <div className="glass-card rounded-2xl p-4 sm:p-5 text-center">
                  <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400">311</div>
                  <div className="text-[10px] sm:text-xs text-slate-400 mt-2 leading-5">
                    ULBs with MPHS Data Uploaded
                  </div>
                </div>
              </div>

              <div className="glass-card rounded-2xl p-6 sm:p-7">
                <h4 className="text-lg font-bold text-white mb-5">
                  <i className="fa-solid fa-layer-group text-blue-400 mr-2" />
                  What the GARUD Platform Enables
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-5">
                  <div className="flex gap-3">
                    <i className="fa-solid fa-database text-blue-400 mt-1" />
                    <div>
                      <h5 className="text-sm font-bold text-slate-200">
                        Centralized Spatial Repository
                      </h5>
                      <p className="text-xs text-slate-400 mt-1 leading-5">
                        Integration and management of urban spatial and non-spatial datasets.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <i className="fa-solid fa-chart-line text-cyan-400 mt-1" />
                    <div>
                      <h5 className="text-sm font-bold text-slate-200">GIS Analytics &amp; DSS</h5>
                      <p className="text-xs text-slate-400 mt-1 leading-5">
                        Spatial analysis and decision-support tools for planning and governance.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <i className="fa-solid fa-mobile-screen-button text-emerald-400 mt-1" />
                    <div>
                      <h5 className="text-sm font-bold text-slate-200">Field Data Collection</h5>
                      <p className="text-xs text-slate-400 mt-1 leading-5">
                        Mobile-based surveys with geo-tagging and spatial validation.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <i className="fa-solid fa-robot text-indigo-400 mt-1" />
                    <div>
                      <h5 className="text-sm font-bold text-slate-200">AI-enabled Interaction</h5>
                      <p className="text-xs text-slate-400 mt-1 leading-5">
                        Chatbot and voice-based query capabilities for interacting with spatial
                        data.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <i className="fa-solid fa-gauge-high text-amber-400 mt-1" />
                    <div>
                      <h5 className="text-sm font-bold text-slate-200">Monitoring Dashboards</h5>
                      <p className="text-xs text-slate-400 mt-1 leading-5">
                        Visualization of projects, municipal assets and urban services.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <i className="fa-solid fa-people-arrows-left-right text-rose-400 mt-1" />
                    <div>
                      <h5 className="text-sm font-bold text-slate-200">Departmental Integration</h5>
                      <p className="text-xs text-slate-400 mt-1 leading-5">
                        Common GIS framework and APIs for data sharing across departments.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3">
                  Departmental Systems &amp; Data Integration
                </h4>
                <div className="flex flex-wrap gap-2">
                  {[
                    "E-NagarPalika (ENP 2.0)",
                    "ABPAS",
                    "Master Plan",
                    "AMRUT",
                    "SAMPADA",
                    "SCADA Dashboard"
                  ].map((item) => (
                    <span
                      key={item}
                      className="text-xs px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14 pt-9 border-t border-slate-800">
            <div className="text-center mb-7">
              <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                Decision Support System
              </span>
              <h4 className="text-2xl font-extrabold text-white mt-2">GIS Analytical Tools</h4>
              <p className="text-xs text-slate-400 mt-2">
                Tools that support property assessment, spatial analysis, planning and
                infrastructure monitoring.
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="glass-card rounded-xl p-4">
                <i className="fa-solid fa-house text-blue-400 mb-2" />
                <p className="text-xs font-semibold text-slate-200">Search My Property</p>
              </div>
              <div className="glass-card rounded-xl p-4">
                <i className="fa-solid fa-magnifying-glass-chart text-cyan-400 mb-2" />
                <p className="text-xs font-semibold text-slate-200">Identify New Properties</p>
              </div>
              <div className="glass-card rounded-xl p-4">
                <i className="fa-solid fa-indian-rupee-sign text-emerald-400 mb-2" />
                <p className="text-xs font-semibold text-slate-200">Tax Evaluation Analysis</p>
              </div>
              <div className="glass-card rounded-xl p-4">
                <i className="fa-solid fa-filter-circle-dollar text-amber-400 mb-2" />
                <p className="text-xs font-semibold text-slate-200">Tax Paid / Unpaid Status</p>
              </div>
              <div className="glass-card rounded-xl p-4">
                <i className="fa-solid fa-bullseye text-indigo-400 mb-2" />
                <p className="text-xs font-semibold text-slate-200">
                  Buffer &amp; Intersection Analysis
                </p>
              </div>
              <div className="glass-card rounded-xl p-4">
                <i className="fa-solid fa-satellite text-cyan-400 mb-2" />
                <p className="text-xs font-semibold text-slate-200">Change Detection Analysis</p>
              </div>
              <div className="glass-card rounded-xl p-4">
                <i className="fa-solid fa-compass-drafting text-rose-400 mb-2" />
                <p className="text-xs font-semibold text-slate-200">Master Plan Analysis</p>
              </div>
              <div className="glass-card rounded-xl p-4">
                <i className="fa-solid fa-robot text-emerald-400 mb-2" />
                <p className="text-xs font-semibold text-slate-200">GARUD AI &amp; SCADA Analysis</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GIS Layers & Services Showcase */}
      <section id="gis-data" className="py-20 relative">
        <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
                Integrated Datasets
              </span>
              <h3 className="text-3xl font-extrabold text-white mt-1">
                Spatial Layers &amp; REST Map Services
              </h3>
            </div>
            <p className="text-slate-400 text-xs max-w-md">
              Real-time ArcGIS MapServer REST endpoints powering state-wide urban governance and
              spatial decisions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="glass-card p-6 rounded-xl border-l-4 border-l-blue-500 space-y-3">
              <div className="text-blue-400 text-xl font-bold">
                <i className="fa-solid fa-map-location" /> Admin Boundaries
              </div>
              <p className="text-slate-400 text-xs">
                State, Division, District, ULB Boundaries &amp; Ward maps.
              </p>
              <div className="text-[10px] text-slate-500 font-mono">Layer ID: 1, 2, 3, 94, 95</div>
            </div>

            <div className="glass-card p-6 rounded-xl border-l-4 border-l-cyan-500 space-y-3">
              <div className="text-cyan-400 text-xl font-bold">
                <i className="fa-solid fa-house-circle-check" /> Property MIS
              </div>
              <p className="text-slate-400 text-xs">
                Residential, Commercial, Mixed Use, Tax Paid/Unpaid Status.
              </p>
              <div className="text-[10px] text-slate-500 font-mono">Layer ID: 14, 15, 16, 39</div>
            </div>

            <div className="glass-card p-6 rounded-xl border-l-4 border-l-indigo-500 space-y-3">
              <div className="text-indigo-400 text-xl font-bold">
                <i className="fa-solid fa-compass-drafting" /> Master Plan 2025-26
              </div>
              <p className="text-slate-400 text-xs">
                Planning Area, Village Boundaries, Zoning &amp; Land Use.
              </p>
              <div className="text-[10px] text-slate-500 font-mono">
                Layer ID: 1, 2, 3 (MasterPlan)
              </div>
            </div>

            <div className="glass-card p-6 rounded-xl border-l-4 border-l-amber-500 space-y-3">
              <div className="text-amber-400 text-xl font-bold">
                <i className="fa-solid fa-plane-arrival" /> AAI CCZM Grid
              </div>
              <p className="text-slate-400 text-xs">
                Airports Authority Height Restrictions &amp; Building NOC Grids.
              </p>
              <div className="text-[10px] text-slate-500 font-mono">Layer ID: 1 (CCZM Grid)</div>
            </div>

            <div className="glass-card p-6 rounded-xl border-l-4 border-l-teal-500 space-y-3">
              <div className="text-teal-400 text-xl font-bold">
                <i className="fa-solid fa-faucet-drip" /> Water &amp; Sewerage
              </div>
              <p className="text-slate-400 text-xs">
                WTP, Intake Wells, OHTs, Sewer Lines, STPs, and Storm Drainage.
              </p>
              <div className="text-[10px] text-slate-500 font-mono">
                SCADA Water/Sewerage Integrated
              </div>
            </div>

            <div className="glass-card p-6 rounded-xl border-l-4 border-l-emerald-500 space-y-3">
              <div className="text-emerald-400 text-xl font-bold">
                <i className="fa-solid fa-leaf" /> Green Spaces &amp; SBM
              </div>
              <p className="text-slate-400 text-xs">
                Parks, Plantations, Forests, AMRUT 2.0 &amp; Processing Plants.
              </p>
              <div className="text-[10px] text-slate-500 font-mono">
                Layer ID: 30, 32, 43, SBM Data
              </div>
            </div>

            <div className="glass-card p-6 rounded-xl border-l-4 border-l-purple-500 space-y-3">
              <div className="text-purple-400 text-xl font-bold">
                <i className="fa-solid fa-landmark-dome" /> Monuments &amp; ASI
              </div>
              <p className="text-slate-400 text-xs">
                Protected Zones (0-100m) &amp; Regulated Buffers (100-300m).
              </p>
              <div className="text-[10px] text-slate-500 font-mono">Monuments MapServer</div>
            </div>

            <div className="glass-card p-6 rounded-xl border-l-4 border-l-rose-500 space-y-3">
              <div className="text-rose-400 text-xl font-bold">
                <i className="fa-solid fa-road" /> Transportation
              </div>
              <p className="text-slate-400 text-xs">
                Road Networks, Railway Lines, Stations, Bus Stands &amp; Helipads.
              </p>
              <div className="text-[10px] text-slate-500 font-mono">
                Layer ID: 45, 56, 59, 64
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 py-10 text-xs text-slate-400">
        <div className="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <i className="fa-solid fa-shield-halved text-blue-500 text-lg" />
            <span>Urban Development &amp; Housing Department, Government of Madhya Pradesh</span>
          </div>
          <p>© 2026 GARUD MP. All Rights Reserved.</p>
        </div>
      </footer>

      <GarudChatbot />
    </div>
  );
}
