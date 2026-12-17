/**
 * BeamWeft — Unified Bilingual Engine (zh-CN / en)
 *
 * Shared across /, /tools/, /benchmarks/, /kb/, and synchronized with
 * /skills/beamweft-agent-toolkit/ via localStorage ("beamweft-lang") & ?lang=.
 *
 * Design principles:
 *   - Zero external dependencies, zero FOUC for default zh-CN visitors.
 *   - Explicit ?lang=en / ?lang=zh wins; else saved localStorage preference;
 *     else first-visit browser locale (non-zh defaults to English for international users).
 *   - Dispatches `beamweft:lang` event so interactive canvases/HUD/calculators re-render live.
 */

const STORAGE_KEY = 'beamweft-lang';

function detectInitialLang() {
  if (typeof window === 'undefined') return 'zh';
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'zh') return q;
  } catch {}
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {}
  const navLang = (typeof navigator !== 'undefined' && (navigator.language || navigator.languages?.[0]) || 'zh-CN').toLowerCase();
  return navLang.startsWith('zh') ? 'zh' : 'en';
}

let currentLang = detectInitialLang();
const originals = new WeakMap();

export function getLang() {
  return currentLang;
}

export function isEn() {
  return currentLang === 'en';
}

export function t(zh, en) {
  return currentLang === 'en' ? en : zh;
}

/** Dictionaries keyed by data-i18n / data-i18n-html attribute values (English strings). */
const DICT = {
  // ── Shared Navigation & Footer ──────────────────────────────────────────────
  'nav.home': 'Home',
  'nav.workbench': 'Workbench',
  'nav.kb': 'Knowledge Base',
  'nav.tools': 'Calculators',
  'nav.benchmarks': 'Benchmarks',
  'nav.downloads': 'Download',
  'nav.toolkit': 'AI Toolkit',
  'nav.github': 'GitHub',
  'nav.community': 'Community',
  'nav.top': 'Back to Top',
  'nav.skip': 'Skip to main content',
  'nav.menu': 'Menu',

  // ── Homepage: Hero & 6-Chapter One Beam Narrative ───────────────────────────
  'home.eyebrow': '<span class="pulse-mark" aria-hidden="true"></span>APACHE-2.0 OPEN SOURCE · 64 DETERMINISTIC LASER SOLVERS · 13 MCP TOOLS',
  'home.lede': 'From a single beam to an entire optical system.',
  'home.desc': 'An open-source, general-purpose laser and optical simulation platform for arbitrary wavelengths and topologies — assemble single-pass trains, resonators, and multi-stage chains on an interactive bench, or let AI agents invoke 64 double-precision physics solvers completely offline.',
  'home.ctaDesktop': '<svg class="icon" aria-hidden="true"><use href="#download-icon"/></svg>Download for Windows',
  'home.ctaToolkit': '<svg class="icon" aria-hidden="true"><use href="#code-icon"/></svg>Get AI Toolkit',
  'home.ctaSource': 'GitHub Source ↗',
  'home.hint': '<i></i>Move cursor to slide lens · Click to fire optical pulse · Scroll through 5 physics domains',

  'ch1.title': 'Paraxial propagation &amp; exact Gaussian envelopes.',
  'ch1.desc': 'Every lens, dielectric interface, and free-space drift is propagated with complex <code>q</code> parameters and double-precision ABCD matrices—giving live <code>1/e²</code> beam waists, Rayleigh ranges, and caustic envelopes matching reZonator 2 within ≤ 8×10⁻¹⁶.',
  'ch1.t1': 'ABCD Matrices',
  'ch1.t2': 'Complex q-Parameter',
  'ch1.t3': 'Oblique Astigmatism',
  'ch1.t4': 'M² Caustic Fit',

  'ch2.title': 'Resonator stability &amp; self-consistent thermal lensing.',
  'ch2.desc': 'Planar, spherical, folded, and ring cavities solve on one freeform bench. End-pumped thermal focal length and intracavity mode radii iterate to a fixed point, mapping 1D/2D stability zones, thermal roll-over, and active/passive Q-switching dynamics.',
  'ch2.t1': 'Standing & Ring',
  'ch2.t2': 'Thermal Fixed Point',
  'ch2.t3': '2D Stability Map',
  'ch2.t4': 'Q-Switch Rate Eqs',

  'ch3.title': 'General crystal phase matching &amp; frequency conversion.',
  'ch3.desc': 'Specify any uniaxial or biaxial nonlinear crystal to solve phase-matching angles and thermal acceptance bandwidths—coupling Poynting-vector walk-off, diffraction, and pump depletion across SHG, SFG, DFG, OPA, OPO, and stimulated Raman.',
  'ch3.t1': 'SHG / SFG / DFG',
  'ch3.t2': 'OPA / OPO',
  'ch3.t3': 'Stimulated Raman',
  'ch3.t4': 'Manley–Rowe Exact',

  'ch4.title': 'Ultrafast pulse dispersion &amp; multilayer coatings.',
  'ch4.desc': 'Couple parallel-grating GDD/TOD stretching and compression, GNLSE soliton and SPM evolution, thin-film TMM s/p reflectance spectra, and Frantz–Nodvik saturated amplification inside one unified engineering project.',
  'ch4.t1': 'Grating CPA',
  'ch4.t2': 'GNLSE Evolution',
  'ch4.t3': 'TMM Coatings',
  'ch4.t4': 'MOPA Amplification',

  'ch5.title': 'Beyond paraxial: full 2D scalar diffraction.',
  'ch5.desc': 'When a beam hits hard apertures, phase masks, or strong aberrations, 2D Fresnel FFT and angular-spectrum propagation take over—capturing near-field ripples, Airy focal disks, far-field sidelobes, and D4σ camera spot metrics.',
  'ch5.t1': '2D Fresnel FFT',
  'ch5.t2': 'Angular Spectrum',
  'ch5.t3': 'Airy Rings',
  'ch5.t4': 'D4σ Spot Analysis',
  'ch5.cta': '↓ Tune the interactive resonator below',

  // ── Homepage: Telemetry Strip ───────────────────────────────────────────────
  'telem.1': 'Deterministic laser & optical solvers',
  'telem.2': 'Double-precision benchmark accuracy',
  'telem.3val': 'ABCD · Thermal · FFT',
  'telem.3': 'Resonators, dynamics, nonlinear & coatings',
  'telem.4': 'Free & open source · 100% local offline',

  // ── Homepage: Interactive Cavity Lab ────────────────────────────────────────
  'lab.title': 'Now, tune a <span>resonator live.</span>',
  'lab.desc': 'Drag mirror curvatures, cavity length, and crystal position directly in the browser to inspect round-trip ABCD eigenmodes, <code>g₁g₂</code> stability islands, and intracavity ray tracing—zero install, pure client-side physics.',

  // ── Homepage: Workbench Section ─────────────────────────────────────────────
  'bench.title': 'General-purpose laser &amp; optical<br><span>freeform workbench.</span>',
  'bench.desc': 'Not locked to a single laser type or physics regime—build single-pass beam shapers, planar/folded/ring cavities, 2D thermal stability maps, Q-switched MOPA amplifiers, nonlinear frequency converters, ultrafast CPA, TMM coatings, and 2D Fresnel diffraction in one editable <code>.beamweft</code> project.',
  'bench.tabThermal': 'Thermal 2D Stability<span lang="en">RESONATOR · THERMAL</span>',
  'bench.tabFresnel': '2D Fresnel Diffraction<span lang="en">WAVE · FRESNEL FFT</span>',
  'bench.tabPulse': 'Q-Switch × Coatings<span lang="en">PULSE · TMM</span>',
  'bench.tabRaman': 'Multi-Stage Chain<span lang="en">SYSTEM CHAIN DEMO</span>',
  'bench.liveBadge': '<i></i>REAL SOLVER · LIVE COMPUTE',
  'bench.zoom': '<svg class="icon" aria-hidden="true"><use href="#expand-icon"/></svg>Expand',
  'bench.imgType': 'Physics Engine Render',

  // ── Homepage: Downloads Section ─────────────────────────────────────────────
  'dl.title': 'Precompiled binaries &amp; <span>open source.</span>',
  'dl.desc': 'The entire 64-solver deterministic optical physics engine is open source under <strong>Apache-2.0</strong>. Download ready-to-run Windows installers with zero setup or activation, or inspect the full source on GitHub—<code>.beamweft</code> projects sync seamlessly.',
  'dl.desktopTitle': 'BeamWeft Desktop',
  'dl.desktopDesc': 'Native precompiled Windows x64 workbench (double-click <code>.exe</code> to run—no Python/Node setup, no activation). Includes the freeform optical bench (6 categories, 27 components, live scrub sliders, bypass/pump coupling, reusable sub-modules), SystemChain, dark/light themes, 64 physics solvers, publication dark/white export, and optional built-in Agent.',
  'dl.desktopBtn': '<svg class="icon" aria-hidden="true"><use href="#download-icon"/></svg>Download Windows Installer',
  'dl.desktopSource': 'Browse GitHub Source ↗',
  'dl.desktopFoot': 'Windows x64 installer · 42 native Cython-accelerated modules<br>100% free, no login/activation, pure local offline execution<br><a class="text-link" href="https://github.com/Hewei603/BeamWeft/releases" target="_blank" rel="noreferrer">SHA256SUMS &amp; release notes</a>',

  'dl.kitTitle': 'BeamWeft <em>AI Toolkit</em>',
  'dl.kitDesc': 'Connect all 64 physics solvers, 13 symmetric MCP/CLI tools, and publication dark/light plotting into Antigravity, Codex, Claude Code, WorkBuddy, TRAE, or DeepSeek Harness in one command—free, offline, and interoperable with desktop <code>.beamweft</code> files.',
  'dl.kitBtn': '<svg class="icon" aria-hidden="true"><use href="#code-icon"/></svg>Install AI Toolkit',
  'dl.kitSource': 'Toolkit GitHub Repo ↗',
  'dl.kitFoot': 'Single-file <code>.pyz</code> installer · One-line PowerShell setup for 6+ Agents<br>Free, no activation, offline · 42 native Cython-accelerated modules<br><a class="text-link" href="./skills/beamweft-agent-toolkit/?lang=en">Supported hosts, setup commands &amp; examples</a>',

  // ── Homepage: Open Source & Community ───────────────────────────────────────
  'comm.title': 'Open source &amp; <span>collaboration.</span>',
  'comm.desc': 'All physics kernels, the desktop workbench, the AI toolkit, and independent verification benchmarks are open on GitHub under Apache-2.0. Bug reports, experimental cross-checks, and research collaborations are welcome.',
  'comm.r1Title': 'BeamWeft Main Workbench',
  'comm.r1Desc': 'Full source for all 64 double-precision optical solvers, React freeform optical bench UI, Windows packaging scripts, and 2,000+ automated regression tests. Stars, forks, issues, and PRs welcome.',
  'comm.r2Title': 'BeamWeft Agent Toolkit',
  'comm.r2Desc': '13 symmetric MCP/CLI tools, zero-Matplotlib publication plotting module, and universal Agent Skill compatible with Antigravity, Codex, Claude Code, TRAE, and any stdio MCP host.',
  'comm.r3Title': 'Independent Benchmarks',
  'comm.r3Desc': 'Reproducible verification scripts covering reZonator 2 cross-checks, Manley–Rowe conservation, passive Q-switch energy balance, GNLSE solitons, and 12-station HeNe experimental holdout fits.',
  'comm.cardTitle': 'Feedback &amp; Research Collaboration',
  'comm.cardLead': 'BeamWeft is 100% free and open source. Reach out anytime for optical modeling questions, numerical bug reports, <strong>experimental validation, or academic collaboration</strong>.',
  'comm.qrZoom': '<svg class="icon" aria-hidden="true"><use href="#expand-icon"/></svg>Zoom',
  'comm.badge': 'BeamWeft Open-Source Author',
  'comm.wecomTitle': 'WeChat / WeCom QR',
  'comm.wecomSub': 'Technical discussion, bug reports, experimental beam cross-checks, and academic or open-source collaboration.',
  'comm.emailLabel': 'Technical & Research Contact',
  'comm.copyEmail': '<svg class="icon" aria-hidden="true"><use href="#copy-icon"/></svg>Copy Email',
  'comm.s1': '<span>01</span><div><strong>Download &amp; run directly</strong>: Grab the Windows installer or AI Toolkit above—all 64 solvers are unlocked out of the box with no license key.</div>',
  'comm.s2': '<span>02</span><div><strong>Audit physics &amp; benchmarks</strong>: Inspect the open-source equations and 2,000+ tests on GitHub for peer review or custom extensions.</div>',
  'comm.s3': '<span>03</span><div><strong>Open an Issue or connect</strong>: Found a numerical discrepancy or need a new optical element? Open a GitHub Issue or email us directly.</div>',
  'comm.s4': '<span>04</span><div><strong>Safety &amp; offline guarantee</strong>: All physics runs 100% locally offline and never controls hardware lasers; optional third-party LLM API keys are billed by your provider.</div>',

  'dialog.close': '<svg class="icon" aria-hidden="true"><use href="#close-icon"/></svg>Close',
  'dialog.qrTitle': 'BeamWeft Open-Source Community',
  'dialog.qrDesc': 'Scan via WeChat / WeCom for laser modeling discussion, bug feedback, or research collaboration—or open a <a href="https://github.com/Hewei603/BeamWeft/issues" target="_blank" rel="noreferrer">GitHub Issue</a> / email <a href="mailto:contact@beamweft.com">contact@beamweft.com</a>.',

  // ── Online Calculators (/tools/) ────────────────────────────────────────────
  'tools.crumb': 'Online Calculators',
  'tools.h1': 'Free Online Laser &amp; Optical Calculators',
  'tools.sub': 'Pure client-side analytical solvers with zero login or server delay. Covers the 4 most frequent photonics lab calculations: Gaussian beam thin-lens focusing, two-mirror resonator g₁g₂ stability, Treacy grating pair GDD/TOD dispersion, and nonlinear/Raman wavelength conversion.',
  'tools.tab1': '1. Gaussian Beam & Thin Lens',
  'tools.tab2': '2. Two-Mirror g₁g₂ Stability',
  'tools.tab3': '3. Treacy Grating GDD / TOD',
  'tools.tab4': '4. Nonlinear & Raman Wavelengths',
  'tools.gTitle': 'Gaussian Beam &amp; Thin-Lens Inputs',
  'tools.gWl': 'Wavelength λ (nm)',
  'tools.gM2': 'Beam Quality M²',
  'tools.gW0': 'Input Waist w₀ (mm)',
  'tools.gD1': 'Object Distance d₁ (waist to lens, mm)',
  'tools.gF': 'Thin-Lens Focal Length f (mm, negative = diverging)',
  'tools.gEqNote': 'Exact complex q-parameter ABCD propagation (with M² effective wavelength scaling).',
  'tools.gOutTitle': 'Live Propagation &amp; Focused Waist Profile',
  'tools.gOutFoot': 'Need thick lenses, Brewster crystals, thermal lensing, or multi-element folded trains? Drag and tune them live in <a href="/#downloads">BeamWeft Desktop</a> with full T/S caustic sweeps.',
  'tools.cTitle': 'Two-Mirror Standing-Wave Cavity',
  'tools.cWl': 'Laser Wavelength λ (nm)',
  'tools.cL': 'Total Cavity Length L (mm)',
  'tools.cR1': 'Mirror M1 ROC R₁ (mm, 0 = flat)',
  'tools.cR2': 'Mirror M2 ROC R₂ (mm, 0 = flat)',
  'tools.cEqNote': 'Convention: R &gt; 0 concave (towards cavity), R = 0 or ∞ flat, R &lt; 0 convex.',
  'tools.cOutTitle': 'Stability Criterion &amp; Fundamental Mode Radii',
  'tools.cOutFoot': 'For real high-power end-pumped resonators with thermal lensing and astigmatic folding, see our <a href="/kb/thermal-lensing-resonator/">38 W Thermal-Lensing Resonator Guide</a> or BeamWeft’s live 2D stability scanner.',
  'tools.tTitle': 'Treacy Parallel Grating Pair (Double-Pass)',
  'tools.tWl': 'Center Wavelength λ₀ (nm)',
  'tools.tN': 'Groove Density N (lines/mm)',
  'tools.tAoi': 'Incidence Angle θ_i (deg)',
  'tools.tSep': 'Perpendicular Separation G (mm)',
  'tools.tTau': 'Transform-Limited Pulse τ₀ (FWHM, fs)',
  'tools.tPass': 'Passes (standard compressor = 2)',
  'tools.tPass2': 'Double-pass (standard compressor)',
  'tools.tPass1': 'Single-pass',
  'tools.tEqNote': 'Exact Treacy (1969) analytical group-delay dispersion (GDD) and third-order dispersion (TOD).',
  'tools.tOutTitle': 'Diffraction Angle, Dispersion &amp; Stretched Duration',
  'tools.tOutFoot': 'For a full 120 fs stretcher → Ti:Sapphire amplifier → compressor CPA chain with residual higher-order dispersion, see our <a href="/kb/femtosecond-grating-cpa/">800 nm Grating CPA Guide</a>.',
  'tools.nTitle': 'Nonlinear Frequency Conversion / Raman Parameters',
  'tools.nProc': 'Nonlinear Optical Process',
  'tools.nShg': 'SHG (ω + ω → 2ω)',
  'tools.nSfg': 'SFG / THG (ω₁ + ω₂ → ω₃)',
  'tools.nDfg': 'DFG / OPA (ω_p − ω_s → ω_i)',
  'tools.nRaman': 'Stimulated Raman SRS (1/λ_s = 1/λ_p − Δν)',
  'tools.nWl1': 'Primary / Pump Wavelength λ₁ (nm)',
  'tools.nWl2': 'Second Wavelength λ₂ (nm)',
  'tools.nShift': 'Raman Shift Δν (cm⁻¹, KGW Nm=901 / Ng=767 / Diamond=1332 / YVO₄=890)',
  'tools.nEqNote': 'Based on photon energy conservation and the Manley–Rowe single-photon quantum limit.',
  'tools.nOutTitle': 'Output Wavelength, Photon Energy &amp; Quantum Limit',
  'tools.nOutFoot': 'For full crystal phase-matching cuts, d_eff, spatial walk-off, and 2D+1D conversion in LBO/BBO/BiBO/KTP/MgO:PPLN, see our <a href="/kb/355nm-lbo-thg/">355 nm LBO THG Guide</a> and <a href="/kb/kgw-raman-yellow-laser/">KGW Raman Guide</a>.',
  'tools.ctaTitle': 'Online calculators are just the start—simulate full laser systems in BeamWeft',
  'tools.ctaDesc': 'BeamWeft Desktop and AI MCP Toolkit include 64 double-precision physics solvers (thermal fixed points, Q-switching, 2D walk-off diffraction, TMM coatings, and GNLSE), free under Apache-2.0 and 100% offline.',
  'tools.ctaBtn1': 'Download Desktop / MCP Toolkit',
  'tools.ctaBtn2': 'View Verification Benchmarks',
  'tools.ctaBtn3': 'Copy Email contact@beamweft.com',
  'tools.qrCaption': 'WeChat / WeCom<br>Feedback &amp; Issues',

  // ── Verification Benchmarks (/benchmarks/) ──────────────────────────────────
  'bench.crumb': 'Verification Benchmarks',
  'bench.h1': 'Independent Physics Verification &amp; Accuracy Benchmarks',
  'bench.sub': 'Trust in optical simulation software comes from reproducible conservation laws, independent third-party cross-checks, and experimental holdout tests—not black-box marketing. Below are the verified numbers for BeamWeft v1.9.1 (64 double-precision solvers · 42 native compiled modules · 2,043 automated tests).',
  'bench.k1': 'reZonator2 paraxial cavity agreement',
  'bench.k2': 'DFG/OPA Manley–Rowe residual',
  'bench.k3': 'Passive Q-switch cycle energy residual',
  'bench.k4': '1st-order soliton 1 L_D shape error',
  'bench.k5val': '2,043 tests',
  'bench.k5': 'Full-stack physics, build & UI green',
  'bench.s1': '1. Core Physics Conservation &amp; Independent Cross-Check Summary',
  'bench.s1p': 'All residuals below were measured on BeamWeft v1.9.1 across CPython 3.11–3.14 (Windows x64 native <code>.pyd</code> vs pure source), with zero wavelength- or crystal-specific curve fitting:',
  'bench.th1': 'Physics Domain / Benchmark',
  'bench.th2': 'Independent Reference / Conservation Law',
  'bench.th3': 'Measured Max Residual',
  'bench.th4': 'Acceptance Criterion &amp; Notes',
  'bench.r1c1': 'Paraxial ABCD cavities (standing, ring, thick lens, GRIN, Brewster)',
  'bench.r1c2': 'Open-source reZonator2 reference + analytical formulas',
  'bench.r1c4': 'Half-trace (A+D)/2, spot radius w(z), wavefront R(z), and T/S astigmatism reach machine precision',
  'bench.r2c1': 'Three-wave mixing DFG / OPA coupled equations',
  'bench.r2c2': 'Manley–Rowe photon-flux conservation',
  'bench.r2c4': 'Exact pump/signal/idler photon flux conservation in lossless media; step-refinement verified',
  'bench.r3c1': 'Cr:YAG passively Q-switched laser dynamics',
  'bench.r3c2': 'Single-cycle energy balance & limit-cycle closure',
  'bench.r3c4': 'Self-consistent cycle closure across population inversion, saturable absorber bleaching & pulse output',
  'bench.r4c1': 'GNLSE ultrashort 1st-order optical soliton propagation',
  'bench.r4c2': 'Analytical sech(t/T₀) soliton over 1 dispersion length L_D',
  'bench.r4c4': 'Split-step Fourier (SSFM) verifies both dispersion operator and self-phase modulation step accuracy',
  'bench.r5c1': '38 W end-pumped thermal cavities (plano-concave, V-folded)',
  'bench.r5c2': 'Thermal fixed-point iteration + LG basis refinement',
  'bench.r5c4': 'All 3 geometries reach thermal fixed point; M² basis-refinement drift stays &lt; 0.5%',
  'bench.r6c1': 'Multilayer thin-film TMM reflectance, phase &amp; GDD',
  'bench.r6c2': 'Independent open-source <code>tmm</code> library + R + T = 1',
  'bench.r6c4': 'Oblique s/p polarization, absorbing films, and high-precision GDD/TOD phase derivatives',
  'bench.r7c1': 'Experimental HeNe caustic holdout (12 train / 4 unseen stations)',
  'bench.r7c2': 'Lab-measured 2D camera second-moment radii (D4σ/2)',
  'bench.r7c4': 'ABCD parameters fitted solely on training stations and evaluated on unseen holdout planes',
  'bench.r8c1': '42 native compiled modules across Python versions',
  'bench.r8c2': 'CPython 3.11 / 3.12 / 3.13 / 3.14 parity across 41 scalars',
  'bench.r8c4': 'Normalized deviation between compiled native extensions and pure Python source &lt; 10⁻¹⁴',
  'bench.s2': '2. Honest Physics Boundaries &amp; Refusal to Fabricate Unconverged Numbers',
  'bench.s2p': 'Unlike generic AI chatbots that hallucinate plausible-looking optics numbers, BeamWeft enforces a strict <strong>deterministic physics contract</strong>:',
  'bench.l1': '<strong>No fake M² on hard-aperture truncation</strong>: An ideal hard aperture truncating nonzero amplitude mathematically diverges in angular second moment. The solver explicitly flags unconverged status with full basis-refinement diagnostics (<code>basis_edge_fraction</code>) and recommends soft-edge apodization or direct 2D diffraction.',
  'bench.l2': '<strong>Nonlinear spatial-frequency guardrails</strong>: During 2D+1D walk-off and strong pump depletion, if energy hits the grid boundary or spatial bandwidth exceeds paraxial sampling limits, the engine marks <code>partial</code> with exact stage-level expansion advice.',
  'bench.l3': '<strong>True crystal symmetry tensors</strong>: Monoclinic point-group-2 crystals such as BiBO project effective nonlinear tensors using exact crystallographic-to-dielectric frame rotations rather than orthorhombic shortcuts.',
  'bench.s3': '3. Objective Comparison with Mainstream Laser &amp; Optical Software',
  'bench.s3p': 'Different optical tools target different physics regimes—no single package solves everything. Below is an honest boundary comparison:',
  'bench.cth1': 'Software',
  'bench.cth2': 'Core Strengths',
  'bench.cth3': 'Typical Limitations',
  'bench.cth4': 'Best-Fit Use Cases',
  'bench.c1s': '64 deterministic solvers, multi-stage <code>SystemChain</code> (thermal cavity + Q-switch + nonlinear/Raman/CPA), 13 native MCP/CLI AI tools, publication dark/white export, Apache-2.0 offline',
  'bench.c1l': 'Focused on unfolded paraxial chains, radial/quasi-2D thermal physics, and 2D+1D scalar diffraction; does not include 3D CAD mechanical FEA stress',
  'bench.c1u': 'Solid-state, nonlinear & ultrafast laser system design, research labs, AI-assisted cavity & conversion optimization',
  'bench.c2s': 'Lightweight, open-source, intuitive cold-cavity ABCD matrix & 2D stability plots',
  'bench.c2l': 'No self-consistent thermal lensing fixed points, Q-switching, multi-stage nonlinear conversion, or ultrafast dispersion',
  'bench.c2u': 'Introductory cold-cavity ABCD modeling and quick resonator teaching checks',
  'bench.c3s': 'Mature 3D finite-element (FEA) thermal deformation and end-face bulging analysis',
  'bench.c3l': 'Expensive commercial license, dated UI, lacks multi-stage nonlinear/ultrafast chains and modern AI Agent interfaces',
  'bench.c3u': 'Ultra-high-power rod/slab 3D thermomechanical stress verification',
  'bench.c4s': 'Classic gold-standard tool for single-stage crystal phase-matching angles, walk-off, and acceptance bandwidths',
  'bench.c4l': 'Single-crystal stage only; does not couple upstream laser resonators, thermal lensing, or multi-stage chains',
  'bench.c4u': 'Rapid single-crystal phase-matching cut angle lookup',
  'bench.c5s': 'Expressive scripting language with rigorous photonics models',
  'bench.c5l': 'Steep script-first learning curve; no interactive visual freeform bench or native MCP protocol',
  'bench.c5u': 'Experienced fiber and solid-state laser specialists comfortable with pure scripting',
  'bench.c6s': 'Industry standard for imaging lens optimization, tolerancing, and non-sequential stray light',
  'bench.c6l': 'Not designed for closed laser resonators, Q-switch rate equations, or nonlinear pulse conversion chains',
  'bench.c6u': 'Imaging optics, beam expanders, scan lenses, and non-sequential illumination',
  'bench.s4': '4. End-to-End Multi-Stage System Blind Verification',
  'bench.s4p': 'All end-to-end laser chains below were cross-verified identically via both Python API and MCP tools, producing editable <code>.beamweft</code> project archives:',
  'bench.bth1': 'Multi-Stage Laser System',
  'bench.bth2': 'Nodes',
  'bench.bth3': 'Coupled Physics Chain &amp; Key Output',
  'bench.bth4': 'Status',
  'bench.b1n': '1064→532→355 nm UV THG System',
  'bench.b1k': '8 nodes',
  'bench.b1d': 'Folded active Q-switch 1064 nm (13.27 W) → LBO-I 12 mm → LBO-II 12 mm → <strong>354.67 nm: 709.7 µJ / 105.8 kW peak</strong>',
  'bench.b2n': '800 nm Femtosecond Grating CPA Chain',
  'bench.b2k': '10 nodes',
  'bench.b2d': '120 fs seed → chirped-mirror stretcher → Ti:Sapphire amp → 1200 line/mm grating compressor → <strong>3.000 nJ / 23.39 kW peak</strong>',
  'bench.b3n': '1064→1176.8 nm KGW Raman Chain',
  'bench.b3k': '7 nodes',
  'bench.b3d': 'Active Q-switch hot cavity → 20 mm KGW (901 cm⁻¹, E∥Nm) SRS conversion & 2D receiver spot',
  'bench.b4n': '1064 + 1550 → 3393 nm MgO:PPLN DFG',
  'bench.b4k': '8 nodes',
  'bench.b4d': '65 °C quasi-phase-matched (QPM) 15 mm MgO:PPLN difference-frequency generation at 3393.42 nm',
  'bench.b5n': '1064→355→266 nm Deep-UV 4HG Cascade',
  'bench.b5k': '10 nodes',
  'bench.b5d': '4-wavelength unified canvas with dual-stage BBO SFG cascade (including walk-off & spectator dispersion)',
  'bench.b6n': '1064 nm Passively Q-Switched Microchip MOPA',
  'bench.b6k': '6 nodes',
  'bench.b6d': 'Cr:YAG passive Q-switch microchip oscillator + single-pass stored-energy amp → <strong>1.965 µJ / 671.1 W peak</strong>',
  'bench.toc1': '1. Core Conservation & Cross-Checks',
  'bench.toc2': '2. Honest Physics Refusal Policy',
  'bench.toc3': '3. Software Comparison Matrix',
  'bench.toc4': '4. Multi-Stage Blind Verification',
  'bench.rel1': '355 nm UV LBO THG Guide',
  'bench.rel2': '38 W Thermal-Lensing Cavity Guide',
  'bench.rel3': 'KGW Raman Yellow Laser Cascade',
  'bench.rel4': 'Free Online Optical Calculators',
  'bench.ctaTitle': 'Verify BeamWeft directly on your own laser data',
  'bench.ctaDesc': 'BeamWeft is 100% open source under Apache-2.0 with zero license gates. Download the Windows installer, audit the benchmarks repository on GitHub, or email <code>contact@beamweft.com</code> for experimental cross-checks and academic collaboration.',
  'bench.ctaBtn1': 'Download Desktop Free',
  'bench.ctaBtn2': 'GitHub Open Source ↗',
  'bench.ctaBtn3': 'Browse Knowledge Base',
  'bench.ctaBtn4': 'Open Online Calculators',
  'bench.qrCaption': 'WeChat / WeCom<br>Discussion &amp; Research',

  // ── Knowledge Base Hub (/kb/) ───────────────────────────────────────────────
  'kb.crumb': 'Knowledge Base',
  'kb.h1': 'Laser Physics &amp; Optical Simulation Knowledge Base',
  'kb.sub': 'Every worked engineering note and physics guide is computed directly by BeamWeft’s 64 double-precision deterministic solvers—complete with equations, validity limits, dark/light publication figures, and conservation checks.',
  'kb.p1': '100% Deterministic Solver Figures',
  'kb.p2': 'Bilingual Photonics Terminology',
  'kb.p3': 'Dark / Paper-White Reading Mode',
  'kb.sec1': 'Representative Worked Examples',
  'kb.sec1p': 'BeamWeft supports arbitrary wavelengths and topologies; these 4 end-to-end engineering notes span distinct physics regimes to illustrate workflows and numerical error bounds.',
  'kb.c1t': 'High-Power End-Pumped Thermal Lensing, Astigmatic Folded Stability Zones &amp; M² Convergence',
  'kb.c1p': 'Quantitative study of a 1030 nm Yb:YAG 14° folded cavity across f_th = 80–500 mm: T/S stability zones, crystal mode drift, and 38 W thermal spherical-aberration M² convergence (&lt; 0.5%).',
  'kb.c1f': 'Read guide & stability curves →',
  'kb.c2t': '800 nm Femtosecond Grating CPA: Treacy GDD/TOD Dispersion Matching Guide',
  'kb.c2p': 'From a 120 fs seed through 100-pass chirped-mirror stretching (+100,000 fs²), Ti:Sapphire Frantz–Nodvik amplification, and 1200 line/mm grating compression back to 121 fs / 23.39 kW peak.',
  'kb.c2f': 'Read guide & dispersion formulas →',
  'kb.c3t': '1064→1176.8 nm KGW Stimulated Raman Conversion &amp; 588.4 nm Yellow SHG Cascade',
  'kb.c3p': 'Covers KGW 901 cm⁻¹ (E∥Nm) SRS gain, pump depletion, 20 mm crystal mode matching, and downstream LBO-I yellow doubling with spectator dispersion and high-frequency grid diagnostics.',
  'kb.c3f': 'Read guide & cascade plots →',
  'kb.c4t': '1064→532→355 nm LBO UV THG Phase Matching, Spatial Walk-Off &amp; 2D Spot Chain',
  'kb.c4p': 'Worked nonlinear cascade example walking through an active Q-switched 1064 nm hot cavity → LBO-I SHG (532 nm) → LBO-II SFG (355 nm) with walk-off spot asymmetry and energy budget.',
  'kb.c4f': 'Read guide & computed figures →',
  'kb.sec2': 'Online Calculators &amp; Independent Verification',
  'kb.h1t': 'Free Online Optical &amp; Laser Calculators (Gaussian / g₁g₂ / Grating / Nonlinear)',
  'kb.h1p': 'Zero login, instant browser physics: live SVG thin-lens Gaussian envelope, two-mirror cavity stability diagram, Treacy grating GDD/TOD stretcher, and nonlinear/Raman quantum limits.',
  'kb.h1f': 'Launch free calculators →',
  'kb.h2t': 'Independent Verification &amp; Accuracy Benchmarks (reZonator / Manley–Rowe / HeNe Lab Fit)',
  'kb.h2p': 'Full cross-verification dataset: reZonator2 ≤ 8×10⁻¹⁶, Manley–Rowe 5.06×10⁻¹⁶, passive Q-switch 1.44×10⁻⁹, 1st-order soliton 7.27×10⁻⁷, and 12-station HeNe experimental holdout.',
  'kb.h2f': 'Inspect benchmarks & comparison →',
  'kb.h3t': 'BeamWeft AI Toolkit: Zero-Hallucination Laser Design in Antigravity / Codex / Claude Code',
  'kb.h3p': 'Connect 64 deterministic solvers via 13 symmetric MCP/CLI tools to eliminate LLM optical hallucinations and export editable <code>.beamweft</code> projects with publication figures.',
  'kb.h3f': 'View MCP setup & commands →',
  'kb.ctaTitle': 'Reproduce these chains or model your own laser system locally',
  'kb.ctaDesc': 'BeamWeft is open source under Apache-2.0: precompiled Windows desktop workbench (dark/light themes), 13 MCP/CLI tools, and full GitHub source—zero activation, 100% offline.',
  'kb.ctaBtn1': 'Download Desktop / Toolkit',
  'kb.ctaBtn2': 'Open Online Calculators',
  'kb.ctaBtn3': 'Copy Email contact@beamweft.com',
  'kb.qrCaption': 'WeChat / WeCom<br>Feedback &amp; Issues',
  'kb.footerBrand': '© 2026 Tundrak · BeamWeft Deterministic Laser &amp; Optical Physics Engine',
};

const PAGE_TITLES = {
  home: {
    zh: 'BeamWeft · 开源通用激光与光学系统仿真工作台 & AI MCP 物理引擎',
    en: 'BeamWeft · Open-Source Laser & Optical Simulation Workbench & AI MCP Physics Engine',
  },
  tools: {
    zh: '免费在线光学与激光计算器（高斯光束 / 谐振腔稳区 / 光栅色散 / 非线性波长）· BeamWeft Tools',
    en: 'Free Online Laser & Optical Calculators (Gaussian / Cavity g₁g₂ / Grating GDD / Nonlinear) · BeamWeft',
  },
  benchmarks: {
    zh: '独立物理验证与精度基准白皮书 · BeamWeft Verification Benchmarks',
    en: 'Independent Physics Verification & Accuracy Benchmarks · BeamWeft',
  },
  kb: {
    zh: '激光物理与光学仿真知识库 · BeamWeft Photonics Knowledge Base',
    en: 'Laser Physics & Optical Simulation Knowledge Base · BeamWeft',
  },
};

function remember(el) {
  if (originals.has(el)) return originals.get(el);
  const snap = {
    html: el.innerHTML,
    text: el.textContent,
    aria: el.getAttribute('aria-label'),
    title: el.getAttribute('title'),
  };
  originals.set(el, snap);
  return snap;
}

export function applyTranslations() {
  const en = currentLang === 'en';
  document.documentElement.lang = en ? 'en' : 'zh-CN';
  document.documentElement.dataset.lang = currentLang;

  const pageId = document.body?.dataset.page;
  if (pageId && PAGE_TITLES[pageId]) {
    document.title = PAGE_TITLES[pageId][currentLang];
  }

  for (const el of document.querySelectorAll('[data-i18n]')) {
    const snap = remember(el);
    const key = el.dataset.i18n;
    el.textContent = en && DICT[key] !== undefined ? DICT[key] : snap.text;
  }

  for (const el of document.querySelectorAll('[data-i18n-html]')) {
    const snap = remember(el);
    const key = el.dataset.i18nHtml;
    el.innerHTML = en && DICT[key] !== undefined ? DICT[key] : snap.html;
  }

  for (const btn of document.querySelectorAll('[data-lang-toggle]')) {
    btn.textContent = en ? '中文' : 'EN';
    btn.lang = en ? 'zh-CN' : 'en';
    btn.setAttribute('aria-label', en ? '切换为中文' : 'Switch to English');
    btn.title = en ? '切换为中文界面' : 'Switch to English';
  }
}

export function setLang(next, { persist = true, updateUrl = true } = {}) {
  const normalized = next === 'en' ? 'en' : 'zh';
  currentLang = normalized;
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, normalized); } catch {}
  }
  if (updateUrl) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', normalized);
      history.replaceState(null, '', url);
    } catch {}
  }
  applyTranslations();
  window.dispatchEvent(new CustomEvent('beamweft:lang', { detail: { lang: normalized } }));
}

export function initI18n() {
  applyTranslations();
  for (const btn of document.querySelectorAll('[data-lang-toggle]')) {
    btn.hidden = false;
    if (btn.dataset.langBound) continue;
    btn.dataset.langBound = '1';
    btn.addEventListener('click', () => {
      setLang(currentLang === 'en' ? 'zh' : 'en');
    });
  }
  window.dispatchEvent(new CustomEvent('beamweft:lang', { detail: { lang: currentLang } }));
}

// Auto-initialize once DOM is parsed
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initI18n, { once: true });
  } else {
    initI18n();
  }
}
