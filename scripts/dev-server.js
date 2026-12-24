const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.wasm': 'application/wasm',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.wav': 'audio/wav',
    '.ico': 'image/x-icon'
};

const NO_CACHE_EXTS = new Set(['.html', '.css', '.js', '.mjs']);

const server = http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0];
    let decodedPath;
    try {
        decodedPath = decodeURIComponent(rawPath);
    } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('400 Bad Request');
        return;
    }

    let filePath = path.resolve(ROOT_DIR, '.' + decodedPath);
    if (filePath !== ROOT_DIR && !filePath.startsWith(ROOT_DIR + path.sep)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('403 Forbidden');
        return;
    }

    fs.stat(filePath, (statErr, stats) => {
        if (!statErr && stats.isDirectory()) {
            if (!decodedPath.endsWith('/')) {
                const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
                res.writeHead(302, { Location: `${decodedPath}/${query}` });
                res.end();
                return;
            }
            filePath = path.join(filePath, 'index.html');
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        fs.readFile(filePath, (err, content) => {
            if (err) {
                if (err.code === 'ENOENT') {
                    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
                    res.end('404 Not Found');
                } else {
                    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
                    res.end(`500 Server Error: ${err.code}`);
                }
                return;
            }

            const headers = {
                'Content-Type': contentType,
                'Access-Control-Allow-Origin': '*'
            };
            if (NO_CACHE_EXTS.has(ext)) {
                headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
            }
            res.writeHead(200, headers);
            res.end(content);
        });
    });
});

server.listen(PORT, () => {
    console.log(`Merry Christmas 3D đang chạy tại: http://localhost:${PORT}`);
});
