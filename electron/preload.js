// Preload script: draait in een geïsoleerde context met toegang tot Node,
// en geeft de renderer (amsterdam_route_planner.html) een klein, veilig
// API-oppervlak via contextBridge. De renderer zelf krijgt GEEN directe
// toegang tot Node/fs/ipcRenderer - alleen tot wat hier expliciet wordt
// doorgegeven.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    isElectron: true,

    // Opent een bestandsdialoog, kopieert het gekozen videobestand naar de
    // app-datamap en geeft { id, name, sizeBytes, url } terug. url is een
    // appvideo://-URL die de <video>-tag direct kan gebruiken (met
    // byte-range/seek-ondersteuning voor scrubben).
    importVideo360: () => ipcRenderer.invoke('video360:import'),

    // Verwijdert een eerder geïmporteerd videobestand van schijf.
    removeVideo360: (id) => ipcRenderer.invoke('video360:remove', id),

    // Auto-update hooks.
    checkForUpdates: () => ipcRenderer.invoke('updater:check'),
    onUpdateStatus: (callback) => {
        const listener = (_event, status) => callback(status);
        ipcRenderer.on('updater:status', listener);
        return () => ipcRenderer.removeListener('updater:status', listener);
    },
    installUpdateNow: () => ipcRenderer.invoke('updater:install'),

    getAppVersion: () => ipcRenderer.invoke('app:getVersion')
});
