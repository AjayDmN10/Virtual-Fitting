# VirtualFit 👗
### AI-Powered Virtual Fitting Room & Smart Wardrobe System

> *Try before you buy. Style before you dress.*

---

## 📌 Table of Contents

1. [About The Project](#about-the-project)
2. [Problem Statement](#problem-statement)
3. [Objectives](#objectives)
4. [Key Features](#key-features)
5. [Tech Stack](#tech-stack)
6. [System Architecture](#system-architecture)
7. [Project Modules](#project-modules)
8. [Implementation Blueprint](#implementation-blueprint)
9. [3-Week Prototype Plan](#3-week-prototype-plan)
10. [Future Scope](#future-scope)
11. [Market Opportunity](#market-opportunity)
12. [Team](#team)
13. [Installation & Setup](#installation--setup)
14. [Folder Structure](#folder-structure)

---

## 🧠 About The Project

**VirtualFit** is a real-time AI-powered virtual fitting room and intelligent wardrobe management platform built using Computer Vision and Deep Learning. It enables users to:

- **Try on clothing items virtually** through a standard webcam in real time
- **Digitize their personal wardrobe** and store it as a smart catalog
- **Receive AI-powered outfit recommendations** tailored to their style, occasion, and preference

Inspired by the wardrobe intelligence of platforms like **Ensemble AI** and the AR try-on concepts of **Myntra Studio**, VirtualFit bridges the gap between physical wardrobes and digital fashion intelligence — making it the first standalone, privacy-first, desktop-based virtual fitting room accessible to everyone.

This project is built as part of the **Computer Vision with OpenCV** course final internal assessment at **SIMATS School of Engineering**, and is also positioned as the **foundation for a future startup product.**

---

## 📌 Problem Statement

- The global fashion industry loses **$500 billion annually** due to purchase returns — majority caused by fit and style uncertainty
- Consumers spend an average of **20–30 minutes daily** deciding what to wear with no intelligent assistance
- Existing virtual try-on solutions are **mobile-only, app-locked, or require expensive in-store hardware**
- Personal wardrobes are **heavily underutilized** — studies show people regularly wear only 20% of their clothing
- Fashion platforms like Myntra and AJIO offer try-on only for **their own catalog** — not the user's existing clothes
- No affordable standalone desktop solution exists that combines **real-time AR try-on + personal wardrobe intelligence**
- There is a clear gap for a **privacy-first, offline-capable, AI-powered personal stylist** accessible to everyone

---

## 🎯 Objectives

### Objective 1 — Real-Time AR Try-On
- Overlay clothing items on live webcam feed using body pose estimation
- Scale and warp clothing dynamically to match the user's body dimensions in real time
- Support tops, jackets, and full outfit overlays with smooth alpha blending

### Objective 2 — Personal Wardrobe Digitization *(Phase 2)*
- Allow users to upload and store their own clothing items with descriptive metadata
- Auto-categorize items by type, color, and occasion suitability
- Build a persistent personal wardrobe database per user profile

### Objective 3 — AI Style Recommendation Engine *(Phase 2)*
- Recommend outfit combinations from the user's own wardrobe
- Classify outfits into style categories — Streetwear, Formals, Semi-Formals, Old Money, Casual, Party
- Generate fresh combinations through a shuffle engine the user may not have considered

### Objective 4 — Style Profile & Personalization *(Phase 2)*
- Build a user style profile based on preferences, body type, and occasion history
- Improve recommendations progressively based on user feedback and outfit ratings
- Suggest when to repeat outfits and when to introduce variety

### Objective 5 — Unified Application Interface
- Deliver all features through one clean, intuitive desktop application
- Enable non-technical users to operate the full pipeline with zero learning curve
- Provide a visually appealing interface suitable for daily personal use

---

## ✨ Key Features

| Feature | Phase | Status |
|---|---|---|
| Real-time webcam clothing overlay | Phase 1 | 🔨 In Development |
| Body pose keypoint detection | Phase 1 | 🔨 In Development |
| Auto clothing scale to body size | Phase 1 | 🔨 In Development |
| Outfit switcher — cycle through catalog | Phase 1 | 🔨 In Development |
| Snapshot save of outfit preview | Phase 1 | 🔨 In Development |
| Style tag filter (Casual, Formal, etc.) | Phase 1 | 🔨 In Development |
| Personal wardrobe upload & storage | Phase 2 | 📋 Planned |
| AI outfit recommendation engine | Phase 2 | 📋 Planned |
| Style classification (6 categories) | Phase 2 | 📋 Planned |
| Occasion-based outfit planner | Phase 2 | 📋 Planned |
| Mobile application | Phase 3 | 🔮 Future |
| Cloud wardrobe sync | Phase 3 | 🔮 Future |

---

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Language | Python 3.10 |
| Body Pose Detection | MediaPipe Pose |
| Computer Vision | OpenCV |
| Image Processing | NumPy, Pillow |
| GUI Framework | Tkinter |
| Data Visualization | Matplotlib *(Phase 2)* |
| Database | SQLite *(Phase 2)* |
| Background Removal | rembg *(Phase 2)* |
| Asset Format | PNG with transparent background |
| Catalog Storage | JSON *(Phase 1)*, SQLite *(Phase 2)* |
| Version Control | Git + GitHub |

---

## 🏗️ System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                        VirtualFit                            │
├─────────────────┬────────────────────┬───────────────────────┤
│  AR Try-On      │  Smart Wardrobe    │   Style AI Engine     │
│  Module         │  Database          │                       │
├─────────────────┼────────────────────┼───────────────────────┤
│ MediaPipe Pose  │ Local SQLite DB    │ Rule-based style      │
│ OpenCV Warp     │ + Image Storage    │ classifier +          │
│ Alpha Blending  │ Metadata tagging   │ Recommendation        │
│ Real-time feed  │ User profiles      │ shuffle engine        │
└─────────────────┴────────────────────┴───────────────────────┘
         ↑                  ↑                     ↑
         └──────────────────┴─────────────────────┘
                    Tkinter GUI Layer
              (Single unified interface)
```

### Data Flow

```
Webcam Feed
     ↓
Detect Body Pose — 33 Keypoints (MediaPipe)
     ↓
Extract Torso Anchor Points (Shoulders + Hips)
     ↓
Calculate Clothing Scale & Placement Origin
     ↓
Load Clothing PNG from Catalog
     ↓
Warp + Scale + Alpha Blend onto Frame
     ↓
Render Final Overlaid Frame in GUI
```

---

## 🧩 Project Modules

The project is divided into **4 domain-specific modules**, each owned by one team member.

---

### Module 1 — Clothing Asset & Catalog Module
**Responsibility:** Manages all clothing PNG assets and catalog metadata. Acts as the data layer for the entire application.

| Task | Parameters | Outcome | Technique |
|---|---|---|---|
| Source and prepare clothing PNGs | 10 items, transparent background | Clean RGBA PNG assets | remove.bg, Pillow |
| Resize assets to standard size | 400x500px uniform dimensions | Consistent asset dimensions | `PIL.Image.resize()` |
| Build clothing catalog file | Name, type, style tags, color, paths | `catalog.json` ready | JSON serialization |
| Write `get_catalog()` | None | Returns full catalog list | JSON `load()` |
| Write `get_clothing_asset(item_id)` | Item ID string | Returns RGBA PNG image | `PIL.Image.open()` |

---

### Module 2 — Body Pose Estimation Module
**Responsibility:** Core computer vision engine. Detects body keypoints from webcam feed and computes anchor coordinates for clothing placement.

| Task | Parameters | Outcome | Technique |
|---|---|---|---|
| Initialize MediaPipe on webcam | Confidence threshold 0.7 | Live skeleton detection | `mp.solutions.pose` |
| Extract 33 keypoint coordinates | RGB frame input | Normalized keypoint map | MediaPipe Pose |
| Isolate torso anchor points | Shoulder + hip keypoints | 4 anchor coordinates | Keypoint indexing |
| Calculate torso dimensions | Anchor coordinates, frame size | `torso_width`, `torso_height` in px | Euclidean distance |
| Write `detect_keypoints(frame)` | BGR webcam frame | Full keypoint dictionary | MediaPipe pipeline |
| Write `get_anchor_points(keypoints)` | Keypoint dictionary | Anchor dict for Module 3 | Coordinate mapping |
| Handle no-person state | Empty frame / no detection | Returns `None` gracefully | Null check logic |

**Anchor Output Format:**
```python
{
  "left_shoulder":    (x, y),
  "right_shoulder":   (x, y),
  "left_hip":         (x, y),
  "right_hip":        (x, y),
  "torso_width":      pixels,
  "torso_height":     pixels,
  "placement_origin": (x, y)
}
```

---

### Module 3 — Clothing Warping & Overlay Module
**Responsibility:** Takes clothing assets and anchor points, applies geometric transformation, and blends clothing onto the live webcam frame.

| Task | Parameters | Outcome | Technique |
|---|---|---|---|
| Load clothing with alpha channel | PNG asset path | RGBA image in memory | `PIL.Image.open()` |
| Resize clothing to torso dimensions | `torso_width`, `torso_height` | Correctly scaled clothing | `PIL.Image.resize()` |
| Position clothing at anchor origin | `placement_origin` coordinates | Correctly placed clothing | NumPy array indexing |
| Apply alpha blending | RGBA clothing + BGR frame | Smooth transparent overlay | Alpha compositing |
| Apply perspective warp | 4 corner points, angle offset | Natural-looking angled overlay | `cv2.getPerspectiveTransform()` |
| Write `overlay_clothing(frame, item, anchors)` | Frame + item + anchor dict | Final blended BGR frame | Full pipeline call |
| Write `save_snapshot(frame)` | BGR frame | Timestamped PNG saved to `/snapshots/` | `cv2.imwrite()` |

---

### Module 4 — Fitting Room Interface Module
**Responsibility:** Builds the complete visual application. Connects all modules into one unified, user-facing desktop interface.

| Task | Parameters | Outcome | Technique |
|---|---|---|---|
| Build Home Screen | App title, Start button | Clean entry screen on launch | Tkinter `Frame`, `Label` |
| Render webcam feed in window | Live frame from Module 3 output | Real-time video inside GUI | `PIL.ImageTk` + `Label` |
| Build catalog panel with thumbnails | Catalog from Module 1 | Clothing grid on sidebar | Tkinter `Canvas` grid |
| Outfit switcher prev/next buttons | Current index, catalog list | Cycles through clothing items | Button callback + index logic |
| Connect item click → overlay change | Selected item ID | Module 3 loads new clothing | Event callback chain |
| Add style filter buttons | Style tag list from catalog | Filters visible catalog items | Tag-based list filter |
| Add snapshot button | Current blended frame | Calls `save_snapshot()`, shows popup | `messagebox.showinfo()` |
| Apply VirtualFit branding | Logo, color scheme, fonts | Professional polished look | Tkinter styling |

---

## 📅 Implementation Blueprint

### Phase Overview

```
PHASE 0          PHASE 1           PHASE 2            PHASE 3
────────         ─────────         ─────────           ────────
Project          Core AR           Smart Wardrobe      Startup
Setup       →    Try-On        →   & Style AI      →   Product
Foundation       Prototype         System              Launch
(Day 1–2)        (Week 1–3)        (Month 2–4)         (Month 5+)
```

---

### Phase 0 — Project Foundation *(Day 1–2)*

**Goal:** Entire team aligned before a single line of code is written.

- [ ] Install Python 3.10 + all libraries on all machines
- [ ] Create and configure GitHub repository with branching strategy
- [ ] Agree on and create shared folder structure
- [ ] Agree on all function signatures between modules
- [ ] Source and identify 10 clothing items for prototype catalog
- [ ] Verify webcam + MediaPipe working on all machines

**Branching Strategy:**
```
main          → stable, demo-ready code only
dev           → active development branch
feature/M1    → Person 1
feature/M2    → Person 2
feature/M3    → Person 3
feature/M4    → Person 4
```

---

### Phase 1 — Core AR Try-On Prototype *(Week 1–3)*

**Goal:** A fully working real-time virtual try-on desktop application.

#### Week 1 — Individual Module Development

| Day | Task | Owner |
|---|---|---|
| Day 1 | Full team setup + GitHub + folder structure | All |
| Day 2 | Source PNG assets + start catalog.json | M1 |
| Day 2 | Get MediaPipe Pose running, print keypoints live | M2 |
| Day 3 | Complete catalog.json + `get_catalog()` function | M1 |
| Day 3 | Extract anchor points reliably | M2 |
| Day 4 | Basic clothing resize from anchor width | M3 |
| Day 4 | Base Tkinter window with webcam feed | M4 |
| Day 5 | Static image overlay test | M3 |
| Day 5 | Side panel with catalog thumbnails | M4 |
| Day 6–7 | Individual module testing + bug fixes | All |

**Week 1 Checkpoint:** Webcam shows keypoints ✅ One item overlays on static image ✅ Base GUI window runs ✅

#### Week 2 — Integration & Core Features

| Day | Task | Owner |
|---|---|---|
| Day 8 | Connect M2 output → M3 — first live try-on | M2 + M3 |
| Day 9 | Fix scaling — clothing resizes as user moves | M3 |
| Day 10 | Connect M3 frames → M4 GUI display | M4 |
| Day 11 | Outfit switcher buttons connected to catalog | M4 |
| Day 12 | Alpha blending for smooth transparent overlay | M3 |
| Day 13 | Handle edge cases — partial body, bad lighting | M2 |
| Day 14 | Full pipeline integration test | All |

**Week 2 Checkpoint:** Full live try-on working ✅ Outfit switching functional ✅ Displayed inside GUI ✅

#### Week 3 — Polish, Testing & Demo Prep

| Day | Task | Owner |
|---|---|---|
| Day 15 | Fix all bugs from Week 2 integration test | All |
| Day 16 | Snapshot save with confirmation popup | M4 |
| Day 17 | Expand catalog to 10 items across style categories | M1 |
| Day 18 | Fine-tune overlay position + scaling accuracy | M3 |
| Day 19 | UI polish — colors, fonts, branding, logo | M4 |
| Day 20 | Final accuracy testing under varied lighting | M2 |
| Day 21 | Full dry run demo — simulate evaluator presentation | All |

**Phase 1 Exit Criteria:**
- ✅ Real-time clothing overlay working on webcam
- ✅ Clothing scales correctly to body size
- ✅ User can switch between 10 outfit options
- ✅ Snapshot saves correctly to `/snapshots/`
- ✅ GUI is clean, labeled, and demo-ready
- ✅ App runs stably for 10+ minutes without crashing
- ✅ Works under normal indoor lighting on MacBook webcam

---

### Phase 2 — Smart Wardrobe & Style AI *(Month 2–4)*

**Goal:** Transform the prototype into a full personal wardrobe intelligence platform.

- Personal wardrobe upload with auto background removal (`rembg`)
- SQLite database for wardrobe items, user profiles, outfit history
- AI style recommendation engine with 6 style categories
- Smart try-on from personal uploaded wardrobe
- Outfit history tracking and personalization engine

**Style Categories Supported:**

| Style | Description |
|---|---|
| 🛹 Streetwear | Oversized, urban, neutral or bold contrast |
| 👔 Formals | Structured, professional, matched tones |
| 🎭 Semi-Formals | Smart casual — collared tops, chinos, loafers |
| 💰 Old Money | Muted tones, classic cuts, minimal patterns |
| 🎉 Party | Bold, statement pieces, fitted silhouettes |
| 😎 Casual | Relaxed fit, everyday comfort combinations |

---

### Phase 3 — Startup Product Launch *(Month 5+)*

**Goal:** Commercial-grade product launch with monetization.

- Cross-platform installer (Windows + Mac + Linux)
- Mobile application (iOS + Android) — React Native + MediaPipe
- Cloud wardrobe sync across devices
- Freemium subscription model activation
- B2B licensing to retail brands and clothing stores
- Fashion brand catalog integration

---

## 📊 Market Opportunity

| Metric | Value |
|---|---|
| Global AR in fashion market (2024) | $7.17 Billion |
| Projected market size (2030) | $29 Billion |
| India online fashion market (2028) | $35 Billion |
| Shoppers who'd buy more with try-on | 67% |
| Average wardrobe utilization rate | Only 20% |

---

## 💰 Future Monetization Model

| Model | Description |
|---|---|
| Freemium SaaS | Free — 20 items; Premium — unlimited + AI features |
| B2B Retail Licensing | License to brands and stores as smart mirror software |
| Fashion Brand API | Brands pay to feature their catalog in try-on engine |
| Personal Stylist Subscription | ₹199/month for AI outfit planning + occasion matching |
| Anonymized Data Insights | Aggregate style trend data sold to fashion brands |

---

## 🔮 Future Scope

- **Body measurement estimation** from webcam for accurate size recommendations
- **Trend analysis** — suggest wardrobe additions based on current fashion trends
- **Social sharing** — share outfit combinations with friends or community
- **AR mirrors** — extend to smart mirror hardware for physical retail stores
- **Voice control** — "Show me something formal for today's meeting"
- **Weather integration** — recommend outfits based on today's weather automatically

---

## 👥 Team

| Member | Module | Responsibility |
|---|---|---|
| Person 1 | Clothing Asset & Catalog Module | PNG assets, catalog.json, asset management functions |
| Person 2 | Body Pose Estimation Module | MediaPipe pipeline, keypoint extraction, anchor computation |
| Person 3 | Clothing Warping & Overlay Module | Warp, scale, alpha blend, snapshot save |
| Person 4 | Fitting Room Interface Module | Full GUI, outfit switcher, branding, main.py integration |

---

## ⚙️ Installation & Setup

### Prerequisites
- Python 3.10
- MacOS / Windows / Linux
- Webcam (built-in or external)

### Step 1 — Clone the Repository
```bash
git clone https://github.com/your-team/VirtualFit.git
cd VirtualFit
```

### Step 2 — Create Virtual Environment
```bash
# Mac / Linux
python3 -m venv virtualfit-env
source virtualfit-env/bin/activate

# Windows
python -m venv virtualfit-env
virtualfit-env\Scripts\activate
```

### Step 3 — Install Dependencies
```bash
pip install opencv-python mediapipe numpy pillow
```

### Step 4 — Run the Application
```bash
python main.py
```

---

## 📁 Folder Structure

```
📁 VirtualFit/
├── 📁 assets/
│   ├── 📁 clothing/            → PNG clothing items (RGBA)
│   └── 📁 thumbnails/          → 80x80px catalog preview images
├── 📁 catalog/
│   └── catalog.json            → Clothing metadata and style tags
├── 📁 snapshots/               → Saved outfit screenshot outputs
├── 📁 modules/
│   ├── catalog_manager.py      → Module 1 — Asset & Catalog
│   ├── pose_engine.py          → Module 2 — Body Pose Estimation
│   ├── overlay_engine.py       → Module 3 — Warping & Overlay
│   └── interface.py            → Module 4 — Fitting Room Interface
├── 📁 utils/
│   └── helpers.py              → Shared utility functions
├── main.py                     → Application entry point
├── requirements.txt            → All Python dependencies
└── README.md                   → This file
```

---

## 📄 Function Interface Agreement

All modules communicate through these agreed function signatures:

| Function | Defined In | Called By | Returns |
|---|---|---|---|
| `get_catalog()` | catalog_manager.py | interface.py | List of catalog items |
| `get_clothing_asset(item_id)` | catalog_manager.py | overlay_engine.py | RGBA PIL Image |
| `detect_keypoints(frame)` | pose_engine.py | overlay_engine.py | Keypoint dictionary |
| `get_anchor_points(keypoints)` | pose_engine.py | overlay_engine.py | Anchor coordinates dict |
| `overlay_clothing(frame, item, anchors)` | overlay_engine.py | interface.py | Blended BGR frame |
| `save_snapshot(frame)` | overlay_engine.py | interface.py | Saved file path |

---

## ⚠️ Known Limitations (Phase 1 Prototype)

- Clothing overlay accuracy reduces at extreme body angles
- Works best with person fully visible in frame
- Requires adequate indoor lighting for reliable pose detection
- Currently supports tops and jackets only — full outfit (top + bottom) in Phase 2
- Clothing PNG catalog is static — user wardrobe upload is a Phase 2 feature

---

## 📜 License

This project is developed for academic purposes at SIMATS School of Engineering as part of the Computer Vision with OpenCV course. All rights reserved by the development team.

---

<div align="center">

**VirtualFit** — *Try before you buy. Style before you dress.*

Built with ❤️ using Python, OpenCV & MediaPipe

</div>
