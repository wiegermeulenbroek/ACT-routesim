// Minimale lokale webserver (geen extra pakketten nodig) voor de browserversie.
// Gebruik: npm run serve   ->   open http://localhost:8080
// Waarom: een pagina die je als bestand opent (file://) stuurt geen Referer mee en dan blokkeert
// OpenStreetMap de kaarttegels. Via http://localhost werkt de kaart gewoon.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;

// Alleen deze bestanden worden uitgeserveerd (niet de hele projectmap).
const FILES = {
    '/': ['amsterdam_route_planner.html', 'text/html; charset=utf-8'],
    '/index.html': ['amsterdam_route_planner.html', 'text/html; charset=utf-8'],
    '/amsterdam_route_planner.html': ['amsterdam_route_planner.html', 'text/html; charset=utf-8'],
    '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'],
    '/sw.js': ['sw.js', 'text/javascript; charset=utf-8'],
    '/icons/icon-192.png': ['icons/icon-192.png', 'image/png'],
    '/icons/icon-512.png': ['icons/icon-512.png', 'image/png'],
    '/icons/icon-maskable-512.png': ['icons/icon-maskable-512.png', 'image/png'],
    '/icons/apple-touch-icon.png': ['icons/apple-touch-icon.png', 'image/png']
};

http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const entry = FILES[pathname];
    if (!entry) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Niet gevonden');
        return;
    }
    fs.readFile(path.join(ROOT, entry[0]), (err, data) => {
        if (err) {
            res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Kon bestand niet lezen');
            return;
        }
        res.writeHead(200, { 'Content-Type': entry[1], 'Cache-Control': 'no-cache' });
        res.end(data);
    });
}).listen(PORT, '127.0.0.1', () => {
    console.log(`ACT Routesimulator draait op http://localhost:${PORT}`);
});
