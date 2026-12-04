# A Gallery of You

A small four-room 3D memory gallery built with HTML, CSS, JavaScript, and Three.js.

## Run locally

Do not open `index.html` directly with a `file://` URL. The project uses JavaScript modules, so run it through a local web server.

### Option 1: VS Code Live Server
1. Open this repository folder in VS Code.
2. Install the **Live Server** extension if it is not already installed.
3. Right-click `index.html` and choose **Open with Live Server**.

### Option 2: Python
Open a terminal in the repository folder and run:

```bash
python -m http.server 5500
```

Then open [http://localhost:5500](http://localhost:5500).

The page loads Three.js from jsDelivr, so an internet connection is required.

## Add photographs

You can add photographs from the **ADD YOUR PHOTOS** button inside the gallery. Uploaded images are stored in the browser's IndexedDB and restored on the same browser and device.

- Uploaded photographs are not uploaded to GitHub or a remote server.
- Clearing this site's browser storage can delete locally saved photographs.
- Browser storage is not shared between devices or browsers.

The repository does not need a bundled photo folder to run. It starts with illustrated placeholder memories and replaces a room's placeholder when an optional sample photograph loads.

If you want to bundle sample photographs, create `assets/photos/` and use these exact filenames:

- `her-1.jpg`
- `her-2.jpg`
- `her-3.jpg`
- `us-1.jpg`
- `us-2.jpg`
- `us-3.jpg`

## Controls

- **W / A / S / D** or arrow keys: move
- **Mouse movement**: look around while the pointer is locked
- **Click a framed photograph**: open its memory
- **Esc**: release the mouse
- **Click the 3D scene**: resume exploring
- **Sound button**: toggle generated ambient tones

Desktop Chrome, Edge, or Firefox with WebGL enabled is recommended.
