import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import QRCode from 'qrcode';
const root = process.cwd();
const mime = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8' };
http.createServer(async (req,res)=>{
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (pathname === '/manus-routes.json') { res.setHeader('Content-Type','application/json; charset=utf-8'); res.end(await readFile(join(root,'public/manus-routes.json'))); return; }
    if (pathname === '/qrcode.min.js') { res.setHeader('Content-Type','text/javascript; charset=utf-8'); res.end(await readFile(join(root,'node_modules/qrcode/build/qrcode.min.js'))); return; }
    const safe = normalize(pathname).replace(/^([/\\]|\.\.(\/|\\))+/, '');
    const file = join(root, safe || 'index.html');
    const data = await readFile(file);
    res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream'); res.end(data);
  } catch { res.statusCode=404; res.end('No encontrado'); }
}).listen(Number(process.env.PORT || 3000),'0.0.0.0',()=>console.log('cajita30 escuchando en 3000'));
