# Nexus Tic-Tac-Toe 🎮

[![Open in Google AI Studio](https://img.shields.io/badge/Google_AI_Studio-View_Live_App-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ais-pre-57c5gkyv5pxhsj3l5u5jiw-7091505717.asia-southeast1.run.app)
[![Build in AI Studio](https://img.shields.io/badge/AI_Studio-Open_Applet-34A853?style=for-the-badge&logo=googlecloud&logoColor=white)](https://ai.studio/build/0a8bb365-b605-46dd-861a-9271455365e0)

[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Nexus Tic-Tac-Toe** is a feature-packed web application featuring **Realtime Online Multiplayer**, an **Unbeatable Minimax AI Engine**, and **Local Pass & Play**. Built with modern React 19, Tailwind CSS v4, Motion animations, and Firebase Firestore, it brings a sleek dark chalkboard aesthetic to life with interactive sound effects and telemetry logging.

> ⚡ **Live Demo**: [Open Nexus Tic-Tac-Toe on Google AI Studio](https://ais-pre-57c5gkyv5pxhsj3l5u5jiw-7091505717.asia-southeast1.run.app)

---

## 🌐 View Live on Google AI Studio

You can launch and interact with the live application instantly without any local setup:

| Resource | Link |
| :--- | :--- |
| 🚀 **Live Web Application** | [ais-pre-57c5gkyv5pxhsj3l5u5jiw-7091505717.asia-southeast1.run.app](https://ais-pre-57c5gkyv5pxhsj3l5u5jiw-7091505717.asia-southeast1.run.app) |
| 🛠️ **Google AI Studio Applet** | [ai.studio/build/0a8bb365-b605-46dd-861a-9271455365e0](https://ai.studio/build/0a8bb365-b605-46dd-861a-9271455365e0) |

---

## ✨ Features

- 🌐 **Realtime Online Arena**:
  - **Instant Quick Match**: Automatically pair with active online players.
  - **Public & Private Rooms**: Create custom 6-character room codes to invite friends.
  - **Live Sync**: Sub-second move updates powered by Firebase Firestore snapshots.
  - **Online Rematches**: Built-in rematch request protocol.

- 🧠 **Unbeatable Minimax AI Engine**:
  - **3 Difficulty Levels**:
    - **Novice**: Relaxed play for casual matches.
    - **Adept**: Balanced strategy with occasional tactical oversights.
    - **Unbeatable**: Complete Minimax algorithm with depth calculation — mathematically impossible to beat.
  - Choose to play as **X** or **O** against the AI.

- 👥 **Local Pass & Play**:
  - Play 2-player matches on the same device.

- 🔊 **Dynamic Audio & Chalk Effects**:
  - Realistic chalk scratch sound synthesis on mark placement.
  - Eraser sound effects on board resets.
  - Winning stroke audio queues.
  - One-click global mute control.

- 📊 **Telemetry & Engine Logs**:
  - Real-time event log tracking player moves, AI decision times, and session state changes.
  - Interactive tally board tracking wins, losses, and draw ratios.

- 🎨 **Responsive Dark Frosted Glass UI**:
  - Modern typography paired with JetBrains Mono & Outfit fonts.
  - Fluid animations powered by `motion/react`.
  - Responsive across desktop, tablet, and mobile touchscreens.

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- npm or pnpm or bun

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/nexus-tic-tac-toe.git
   cd nexus-tic-tac-toe
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Build for production**:
   ```bash
   npm run build
   ```

---

## 🛠️ Technology Stack

| Domain | Technology |
| :--- | :--- |
| **Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 6 |
| **Styling** | Tailwind CSS v4 |
| **Animations** | Motion (`motion/react`) |
| **Icons** | Lucide React |
| **Backend & Realtime DB** | Firebase Firestore & Anonymous Auth |
| **Audio Engine** | Web Audio API / Synthesized Sound Drivers |

---

## 📁 Directory Structure

```text
├── src/
│   ├── components/
│   │   ├── ChalkGrid.tsx       # Interactive 3x3 game board & grid animations
│   │   ├── GameSettings.tsx    # Audio, mode, and difficulty controls modal
│   │   ├── OnlineLobby.tsx     # Realtime online room creation & matchmaker modal
│   │   └── TallyBoard.tsx      # Match scores and statistical telemetry
│   ├── lib/
│   │   └── firebase.ts         # Firebase initialization & Firestore room sync
│   ├── utils/
│   │   ├── minimax.ts          # Minimax algorithm & board win checking
│   │   └── sound.ts            # Web Audio API chalk sound synthesizer
│   ├── App.tsx                 # Main application state & arena layout
│   ├── main.tsx                # Entry point
│   ├── index.css               # Global CSS & Tailwind imports
│   └── types.ts                # TypeScript type definitions
├── firebase-applet-config.json # Firebase project configuration
├── firestore.rules             # Firestore database security rules
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
