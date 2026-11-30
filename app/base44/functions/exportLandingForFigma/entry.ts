import { createClientFromRequest } from 'npm:@base44/sdk@0.8.56';
import { Stagehand } from 'npm:@browserbasehq/stagehand@3.7.3';
import { z } from 'npm:zod@4.4.0';
import JSZip from 'npm:jszip@3.10.1';
import { captureLandingScene } from './captureScene.ts';
import { buildFigmaPlugin, importInstructions } from './figmaPlugin.ts';

async function openCDP(url) {
  const socket = new WebSocket(url);
  const pending = new Map();
  let sequence = 0;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.close(); reject(new Error('Browser connection timed out.')); }, 15000);
    socket.onopen = () => { clearTimeout(timer); resolve(); };
    socket.onerror = () => { clearTimeout(timer); reject(new Error('Browser connection failed.')); };
  });
  socket.onmessage = event => {
    const message = JSON.parse(String(event.data));
    const waiter = pending.get(message.id);
    if (!waiter) return;
    pending.delete(message.id); clearTimeout(waiter.timer);
    if (message.error) waiter.reject(new Error(message.error.message));
    else waiter.resolve(message.result);
  };
  return {
    send(method, params = {}, sessionId = null) {
      return new Promise((resolve, reject) => {
        const id = ++sequence;
        const timer = setTimeout(() => { pending.delete(id); reject(new Error('Browser command timed out: ' + method)); }, 15000);
        pending.set(id, { resolve, reject, timer });
        socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    },
    close() { for (const p of pending.values()) { clearTimeout(p.timer); p.reject(new Error('Browser closed.')); } pending.clear(); socket.close(); },
  };
}

const toBase64 = bytes => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
};

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(error => error.status === 401 ? null : Promise.reject(error));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Only the app administrator can export the landing design.' }, { status: 403 });
    if (req.method !== 'POST') return Response.json({ error: 'Use POST.' }, { status: 405 });
    const session = await base44.asServiceRole.browser.getSession({ sessionTimeoutSeconds: 120 });
    let stagehand;
    let cdp;
    try {
      const { baseURL, token, headers } = base44.asServiceRole.aiGateway.connection();
      stagehand = new Stagehand({ env: 'LOCAL', localBrowserLaunchOptions: { cdpUrl: session.connectionUrl }, model: { modelName: 'openai/gpt_6_luna', apiKey: token, baseURL, headers, openaiEndpointFormat: 'chat' }, disablePino: true });
      await stagehand.init();
      const page = stagehand.context.pages()[0];
      cdp = await openCDP(session.connectionUrl);
      const { targetInfos } = await cdp.send('Target.getTargets');
      const target = targetInfos.find(target => target.type === 'page');
      if (!target) throw new Error('No browser page is available.');
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
      await page.addInitScript(() => {
        localStorage.setItem('konvertin:language', 'id');
        localStorage.setItem('konvertin:theme', 'light');
      });
      await page.goto('https://konvertin.base44.app/', { waitUntil: 'load', timeoutMs: 45000 });
      await page.evaluate(async () => {
        const deadline = Date.now() + 25000;
        while (!document.querySelector('.hero') || !document.querySelector('footer')) {
          if (Date.now() > deadline) throw new Error('The public landing did not finish loading.');
          await new Promise(resolve => setTimeout(resolve, 300));
        }
        await document.fonts.ready;
        const style = document.createElement('style');
        style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}';
        document.head.appendChild(style);
        for (let y = 0; y < document.body.scrollHeight; y += 900) {
          window.scrollTo(0, y);
          await new Promise(resolve => setTimeout(resolve, 70));
        }
        window.scrollTo(0, 0);
        await Promise.all([...document.images].map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.addEventListener('load', resolve, { once: true }); img.addEventListener('error', resolve, { once: true }); setTimeout(resolve, 5000); })));
        await new Promise(resolve => setTimeout(resolve, 400));
      });
      const scene = await page.evaluate(captureLandingScene);
      if (scene.width !== 1440 || !scene.textLayers || !scene.groups.some(group => /footer/i.test(group.name))) throw new Error('The landing capture is incomplete.');
      const imageOps = scene.groups.flatMap(group => group.ops).filter(op => op.type === 'image');
      if (imageOps.length > 30) return Response.json({ error: 'This landing has too many images for a single export.' }, { status: 422 });
      const assets = {};
      for (let i = 0; i < imageOps.length; i++) {
        const op = imageOps[i];
        const image = await page.screenshot({ type: 'png', clip: { x: Math.max(0, op.x), y: Math.max(0, op.y), width: Math.min(op.width, scene.width - Math.max(0, op.x)), height: op.height } });
        const key = 'captured-image-' + i;
        assets[key] = toBase64(image);
        op.source = key;
      }
      const reference = await page.screenshot({ type: 'png', fullPage: true });
      const warnings = ['Animasi dibekukan pada satu keadaan untuk desain statis.'];
      const zip = new JSZip();
      zip.file('manifest.json', JSON.stringify({ name: 'Konvertin Landing Import', api: '1.0.0', main: 'code.js', editorType: ['figma'], documentAccess: 'dynamic-page', networkAccess: { allowedDomains: ['none'] } }, null, 2));
      zip.file('code.js', buildFigmaPlugin(scene, assets));
      zip.file('landing-scene.json', JSON.stringify(scene, null, 2));
      zip.file('landing-reference.png', reference);
      zip.file('BACA-DULU.txt', importInstructions(scene, warnings));
      const archive = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
      const { file_uri } = await base44.asServiceRole.integrations.Core.UploadPrivateFile({ file: new File([archive], 'Konvertin-Landing-Figma.zip', { type: 'application/zip' }) });
      return Response.json({ success: true, file_uri, width: scene.width, height: scene.height, layers: scene.layers, textLayers: scene.textLayers, images: imageOps.length, sections: scene.groups.map(group => group.name), capturedAt: scene.capturedAt, warnings, requiresFigmaDesktop: true, overwritesExistingDesign: false });
    } finally {
      cdp?.close();
      await stagehand?.close().catch(() => {});
      await session.end();
    }
  } catch (error) {
    console.error('Konvertin landing export failed:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}