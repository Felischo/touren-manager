# Touren Manager

Touren Manager is a locally usable expedition planner. Create tours, plan routes, organize equipment and meals, track a budget, and print or save a Mission Brief. The interface is available in German and English.

## Download

- [Windows 64-bit installer](https://github.com/Felischo/touren-manager/releases/latest/download/Touren.Manager.Setup.0.0.0.exe)
- [macOS universal disk image](https://github.com/Felischo/touren-manager/releases/latest/download/Touren-Manager-macOS-universal.dmg) for Intel and Apple Silicon Macs.

The installers are unsigned. Windows may show a SmartScreen warning, and macOS may require you to allow the app to open in Privacy & Security.

## Install and use on macOS

1. Download the [universal macOS DMG](https://github.com/Felischo/touren-manager/releases/latest/download/Touren-Manager-macOS-universal.dmg). It supports both Intel Macs and Apple Silicon Macs; Rosetta is not required.
2. Open the downloaded `.dmg` file.
3. Drag **Touren Manager.app** into the **Applications** folder.
4. Eject the mounted Touren Manager disk image, then open the app from Applications or Spotlight.

### First launch and macOS security

The app is currently not code-signed or notarized, so macOS may warn that it cannot verify the developer. Only use this override for the installer downloaded from this project's GitHub release:

1. In Applications, Control-click **Touren Manager.app** and choose **Open**.
2. Confirm **Open** in the warning dialog. macOS may ask you to approve the app again after an update.
3. If macOS still blocks the app, try opening it once, then go to **System Settings → Privacy & Security**. In the Security section, choose **Open Anyway** for Touren Manager and confirm.

### Data, backups, and updates

Your profile, expeditions, and attached documents are stored locally on that Mac; they are not synchronized to the cloud. To move data to another computer, use **Settings → Local data and backups** to create a JSON backup, then restore it on the other installation. Backups can contain personal details and attached files, so keep them private.

To update the app, quit it, open the newer DMG, and copy the new **Touren Manager.app** into Applications, choosing **Replace** when asked. Make a backup before updating if the data is important.

## Features

- Dashboard and expedition list; create, edit, and delete expeditions.
- Per-expedition route map, waypoint list, distance and elevation summary.
- GPX route import and export, UTM coordinates, OpenStreetMap map tiles, and hiking-route/elevation requests to Valhalla.
- Waypoint editing and ordering, with an offline fallback that keeps saved route data usable.
- Central equipment inventory, expedition packing checklist, meal plan and generated shopping list.
- Per-expedition budget currencies, participant names and roles, and a document checklist with local PDF/JPG/PNG attachments.
- A print-ready Mission Brief with route profile, team roster, equipment, meals, budget and document status.
- Complete local JSON backups, including attached files, with validated restore and a confirmed local-data reset.
- Local profile setup, language and unit preferences, theme and typography settings.

Profile and expedition data are stored in browser `localStorage`; document files are stored locally in IndexedDB. The desktop app uses Electron's persistent browser profile. Web and desktop data stores are separate and can be transferred with a backup; there is no cloud synchronization.

## Requirements

- Node.js 20.19+ or 22.12+ and npm.
- Windows is required to build the Windows installer.
- Internet access is needed for OpenStreetMap map tiles and Valhalla routing/elevation. Offline, saved waypoints remain editable and the Mission Brief uses a local schematic elevation profile; map tiles and automatic route calculations are unavailable and reported in the UI.

## Development

In PowerShell:

```powershell
npm.cmd install
npm.cmd run dev
```

Vite serves the frontend on `http://localhost:5173` and proxies the health endpoint to the local Express server on port `3001`.

To run the desktop app during development:

```powershell
npm.cmd run dev:desktop
```

## Build and Windows desktop app

Create the web production build:

```powershell
npm.cmd run build
```

Create a Windows NSIS installer:

```powershell
npm.cmd run dist:win
```

The installer is written to `release/`. To build an unpacked desktop application instead, run `npm.cmd run dist:dir`. The packaged Electron app serves its frontend from the loopback interface on port `43127`. This stable local origin allows saved browser data to remain available after restarts.

On macOS, run `npm run dist:mac` to create a universal DMG for Intel and Apple Silicon.

## Local data and first start

On the first start, the setup screen asks for a display name, language, unit system, and experience level. The profile is saved locally only after setup is submitted. If the window is closed before submission, setup appears again next time. Later launches use the saved profile and expedition data.

In **Settings → Local data and backups**, create a JSON backup, restore one, or reset the current app profile. A backup contains profile and appearance settings, expeditions, budgets, participants, checklists, and attached files. Import validates the complete backup and replaces the current local profile only after confirmation. Keep backups private: they may contain personal expedition details and documents.

Document attachments are limited to PDF, JPG and PNG files up to 10 MB each. They stay in the local browser profile; the Mission Brief lists their names and attachment status but does not embed the file contents. Budget currency can be selected per expedition; changing currency changes formatting only and does not convert amounts.

For development, `npm.cmd run reset` separately resets Electron development storage after confirmation.

## Docker

Docker serves the built app and health endpoint locally:

```powershell
docker compose up --build
```

Open `http://localhost:3001` (or the port selected with `APP_PORT`). Browser data remains in the browser profile on the computer opening the page.

## Validation

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd audit
```

The automated tests currently cover backup validation and attachment integrity. Browser-level workflows and Electron PDF saving still require manual smoke tests.

## Current limitations

- Offline map tiles and automatic route/elevation calculations require external OpenStreetMap/Valhalla services; no tile downloading or cloud synchronization is provided.
- Budget amounts are not converted when an expedition's currency is changed.
- Web-browser and Electron stores remain independent; transfer between them is manual through a backup.

## License

This project is licensed under the MIT License. See [LICENSE](./LICENSE) for details.
