// Electron main process voor de Amsterdam Route & Muziek Planner desktop-app.
// Laadt de bestaande amsterdam_route_planner.html (dezelfde bron als de webversie)
// in een BrowserWindow, en voegt twee dingen toe die alleen als desktop-app kunnen:
//   1. Echte bestandsopslag voor 360°-video's (i.p.v. base64 in localStorage).
//   2. Automatische updates via GitHub Releases (electron-updater).
const { app, BrowserWindow, ipcMain, dialog, protocol, net, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const crypto = require('crypto');
const { pathToFileURL } = require('url');

// electron-updater is optioneel: als het pakket (nog) niet geïnstalleerd is,
// valt de app terug op "geen auto-update" i.p.v. te crashen.
let autoUpdater = null;
try {
    ({ autoUpdater } = require('electron-updater'));
} catch (e) {
    console.warn('electron-updater niet beschikbaar, auto-update uitgeschakeld:', e.message);
}

const TILE_REFERER = 'https://wiegermeulenbroek.github.io/ACT-routesim/';
const VIDEO_SCHEME = 'appvideo';
const VIDEOS_DIRNAME = 'videos';
const VIDEOS_MANIFEST = 'videos-manifest.json';

// Het appvideo://-schema moet als "privileged" geregistreerd worden VOORDAT app
// klaar is, met stream+range-ondersteuning, anders werkt scrubben in de <video>-tag niet.
protocol.registerSchemesAsPrivileged([
    {
        scheme: VIDEO_SCHEME,
        privileges: {
            standard: true,
            secure: true,
            supportFetchAPI: true,
            stream: true,
            bypassCSP: true,
            corsEnabled: true
        }
    }
]);

function getVideosDir() {
    return path.join(app.getPath('userData'), VIDEOS_DIRNAME);
}

function getManifestPath() {
    return path.join(getVideosDir(), VIDEOS_MANIFEST);
}

async function readManifest() {
    try {
        const raw = await fsp.readFile(getManifestPath(), 'utf-8');
        return JSON.parse(raw);
    } catch (e) {
        return {};
    }
}

async function writeManifest(manifest) {
    await fsp.writeFile(getManifestPath(), JSON.stringify(manifest, null, 2), 'utf-8');
}

function videoIdToUrl(id) {
    return `${VIDEO_SCHEME}://${id}`;
}

async function handleImportVideo360(mainWindow) {
    const result = await dialog.showOpenDialog(mainWindow, {
        title: 'Kies een 360°-video van de rondvaart',
        properties: ['openFile'],
        filters: [
            { name: 'Video', extensions: ['mp4', 'mov', 'webm', 'mkv', 'm4v'] }
        ]
    });
    if (result.canceled || !result.filePaths[0]) return null;

    const sourcePath = result.filePaths[0];
    const ext = path.extname(sourcePath) || '.mp4';
    const id = crypto.randomUUID();
    const videosDir = getVideosDir();
    await fsp.mkdir(videosDir, { recursive: true });
    const destPath = path.join(videosDir, `${id}${ext}`);
    await fsp.copyFile(sourcePath, destPath);

    const stats = await fsp.stat(destPath);
    const manifest = await readManifest();
    manifest[id] = {
        fileName: path.basename(destPath),
        originalName: path.basename(sourcePath),
        importedAt: Date.now(),
        sizeBytes: stats.size
    };
    await writeManifest(manifest);

    return {
        id,
        name: path.basename(sourcePath, ext),
        sizeBytes: stats.size,
        url: videoIdToUrl(id)
    };
}

async function handleRemoveVideo360(id) {
    if (!id) return false;
    const manifest = await readManifest();
    const entry = manifest[id];
    if (entry) {
        const filePath = path.join(getVideosDir(), entry.fileName);
        try { await fsp.unlink(filePath); } catch (e) { /* al weg, prima */ }
        delete manifest[id];
        await writeManifest(manifest);
    }
    return true;
}

function registerVideoProtocol() {
    protocol.handle(VIDEO_SCHEME, async (request) => {
        try {
            const id = request.url.replace(`${VIDEO_SCHEME}://`, '').replace(/\/$/, '');
            const manifest = await readManifest();
            const entry = manifest[id];
            if (!entry) return new Response('Video niet gevonden', { status: 404 });
            const filePath = path.join(getVideosDir(), entry.fileName);
            // net.fetch op een file://-URL respecteert Range-headers, wat nodig is
            // voor vlot scrubben/seeken in grote videobestanden.
            return net.fetch(pathToFileURL(filePath).toString(), {
                headers: request.headers
            });
        } catch (e) {
            console.error('appvideo protocol error:', e);
            return new Response('Interne fout bij laden video', { status: 500 });
        }
    });
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1440,
        height: 900,
        minWidth: 1024,
        minHeight: 700,
        title: 'ACT Routesimulator',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });

    win.loadFile(path.join(__dirname, '..', 'amsterdam_route_planner.html'));

    win.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    return win;
}

function setupAutoUpdater(mainWindow) {
    if (!autoUpdater) return;
    autoUpdater.autoDownload = false;

    const send = (status) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('updater:status', status);
        }
    };

    autoUpdater.on('checking-for-update', () => send({ state: 'checking' }));
    autoUpdater.on('update-available', (info) => {
        send({ state: 'available', version: info.version });
        autoUpdater.downloadUpdate();
    });
    autoUpdater.on('update-not-available', () => send({ state: 'not-available' }));
    autoUpdater.on('error', (err) => send({ state: 'error', message: err?.message || String(err) }));
    autoUpdater.on('download-progress', (progress) => send({ state: 'downloading', percent: progress.percent }));
    autoUpdater.on('update-downloaded', (info) => send({ state: 'downloaded', version: info.version }));

    ipcMain.handle('updater:check', () => {
        try { autoUpdater.checkForUpdates(); } catch (e) { send({ state: 'error', message: e.message }); }
    });
    ipcMain.handle('updater:install', () => {
        autoUpdater.quitAndInstall();
    });

    // Automatisch één keer checken kort na opstarten, stil op de achtergrond.
    setTimeout(() => {
        try { autoUpdater.checkForUpdates(); } catch (e) { /* stille fout, gebruiker kan handmatig checken */ }
    }, 3000);
}

// OpenStreetMap blokkeert tegelverzoeken zonder geldige Referer (usage policy). Een pagina die via
// file:// geladen wordt stuurt er geen mee, dus voegen we hem hier toe voor alleen de tegelserver.
function setupTileReferer() {
    session.defaultSession.webRequest.onBeforeSendHeaders(
        { urls: ['https://tile.openstreetmap.org/*', 'https://*.tile.openstreetmap.org/*'] },
        (details, callback) => {
            details.requestHeaders['Referer'] = TILE_REFERER;
            callback({ requestHeaders: details.requestHeaders });
        }
    );
}

app.whenReady().then(() => {
    setupTileReferer();
    registerVideoProtocol();
    const mainWindow = createWindow();
    setupAutoUpdater(mainWindow);

    ipcMain.handle('video360:import', () => handleImportVideo360(mainWindow));
    ipcMain.handle('video360:remove', (_event, id) => handleRemoveVideo360(id));
    ipcMain.handle('app:getVersion', () => app.getVersion());

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
