# anomalee — Tea of Heaven

> Interactive 3D web experience untuk **ANOMALEE**, matcha & coffee bar di Rajagaluh Lor, Majalengka.  
> Dibangun dengan Next.js, React Three Fiber, custom GLSL shaders, dan GSAP scroll choreography.

![Next.js](https://img.shields.io/badge/Next.js-16.4.6-120e0b?style=flat-square&logo=nextdotjs&logoColor=f3ecdf)
![React](https://img.shields.io/badge/React-19.3.0-120e0b?style=flat-square&logo=react&logoColor=8cab64)
![Three.js](https://img.shields.io/badge/Three.js-0.187-120e0b?style=flat-square&logo=threedotjs&logoColor=f3ecdf)
![TypeScript](https://img.shields.io/badge/TypeScript-5-120e0b?style=flat-square&logo=typescript&logoColor=8cab64)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-120e0b?style=flat-square&logo=tailwindcss&logoColor=8cab64)

---

## Fitur Utama

- **Cinematic 3D Studio Scene** — PET cup realistis dengan custom GLSL liquid shader (gradien matcha/milk), kondensasi air (Fresnel + specular), es batu animasi, partikel uap, dan pencahayaan 3-spotlight di atas studio cyclorama `<Backdrop>`.
- **Scroll Choreography (4 Section)**
  - `00` **Intro (`Hero`)** — Presentasi utama dengan floating coffee beans & matcha blossoms di jalur spline 3D.
  - `01` **Ritual** — Jalur berubah menjadi double-helix Yin-Yang spiral mengelilingi cup.
  - `02` **Menu** — Eksplorasi varian minuman dengan palet warna dan transisi kamera.
  - `03` **Kunjungi (`Location`)** — Transisi kamera `back.out(1.65)` (efek pengereman halus), spiral efek fade ke `0`, dan elemen jatuh ke lantai menggunakan custom drop & stacking physics engine.
- **Interaksi Pointer & Rack-Focus**
  - Hover pada objek 3D (cup, biji kopi, bunga matcha, daun teh) memicu pointer repulsion dan mengarahkan titik fokus **Depth of Field** serta pusat **Spiral Zoom** ke objek yang disentuh.
- **Custom Post-Processing Pipeline** — `DepthOfField`, `SpiralZoom` (custom GLSL radial swirl + RGB color dispersion), `Bloom`, `ChromaticAberration` dinamis, `Noise`, dan `Vignette`.
- **Cinematic Preloader** — Weighted asset preloading (`biji-kopi.glb`, `bunga.glb`, fonts, textures) dengan animasi canvas spiral, scanlines, counter `000→100`, dan curtain wipe exit.
- **Live GUI Control (`SceneDebugGui`)** — Panel kontrol real-time untuk mengatur jumlah objek terpisah (Desktop & Mobile), partikel, pencahayaan, dan post-processing dengan fitur **Copy** langsung ke format TypeScript (`defaultTuning`).

---

## Tech Stack

| Kategori | Teknologi |
| --- | --- |
| **Framework** | Next.js 16 (Pages Router), React 19, TypeScript |
| **3D & Shaders** | Three.js, `@react-three/fiber`, `@react-three/drei`, Custom GLSL |
| **Post-Processing** | `@react-three/postprocessing`, `postprocessing` |
| **Animasi & Scroll** | GSAP (`ScrollTrigger`, `SplitText`), Lenis Smooth Scroll |
| **Styling & Font** | Tailwind CSS v4, `Bricolage Grotesque`, `Plus Jakarta Sans`, `IBM Plex Mono` |

---

## Struktur Proyek

```text
src/
├── components/
│   ├── animation/       # SmoothScroll (Lenis), ScrollProgress, Reveal, MaskText, Marquee
│   ├── sections/        # Hero, Ritual, Menu, Location
│   ├── three/           # Scene, Cup, FloatingElements, AmbientGeometry, Effects,
│   │                    # SpiralZoomEffect, Lights, Backdrop, SceneScrollController
│   └── ui/              # Loader, Navbar, SceneDebugGui, Cursor, NoiseOverlay, LocalTime
├── hooks/               # useMediaQuery, usePrefersReducedMotion
├── lib/                 # sceneState, tuningStore, dropPhysics, pointerRepulsion,
│                        # products, site, gsap, utils
├── pages/               # _app.tsx, _document.tsx, index.tsx, api/hello.ts
└── styles/              # globals.css
public/
├── asset/               # Gambar & aset statis
└── models/              # Aset 3D (.glb): biji-kopi.glb, bunga.glb
```

---

## Memulai Development

### Prasyarat

- Node.js 20+
- npm / pnpm / yarn

### Instalasi & Menjalankan Server

```bash
# Install dependencies
npm install

# Jalankan development server
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

### Scripts

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan Next.js development server |
| `npm run build` | Membuat production build |
| `npm run start` | Menjalankan production server hasil build |
| `npm run typecheck` | Mengecek tipe TypeScript (`tsc --noEmit`) |
| `npm run lint` | Menjalankan ESLint |

---

## Konfigurasi Scene (Desktop & Mobile)

Pengaturan default jumlah objek, pencahayaan, dan post-processing tersimpan di [`src/lib/tuningStore.ts`](src/lib/tuningStore.ts):

- **Desktop**: `beanCount`, `blossomCount`
- **Mobile (`< 768px`)**: `beanCountMobile`, `blossomCountMobile` (lebih ringan untuk performa perangkat mobile)

Anda dapat menyesuaikan nilai secara langsung lewat tombol **GUI Control** di pojok kanan bawah, lalu klik **Copy** untuk menyalin blok `export const defaultTuning: SceneTuning = { ... };`.

---

## Lokasi Bar

**ANOMALEE** — *Tea of Heaven*  
Jl. Pangeran Muhamad, Rajagaluh Lor, Kec. Rajagaluh, Kabupaten Majalengka, Jawa Barat 45472  
Jam Operasional: Senin – Minggu, 12.00 – 21.00 WIB  
Instagram: [@Anomaleestation](https://instagram.com/anomaleestation)

---

## Lisensi & Hak Cipta

© 2024–2026 **ANOMALEE** (`anomalee — Tea of Heaven`). All rights reserved.  
Seluruh desain visual, aset 3D, shader, dan kode sumber di repositori ini dibuat khusus untuk **ANOMALEE** dan tidak diperkenankan untuk didistribusikan ulang atau digunakan secara komersial tanpa izin tertulis.

**Developer:** [@humaini_09](https://www.instagram.com/humaini_09/)
