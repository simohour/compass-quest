// 一度開けば電波なしでも動くようにする。保存ずみをすぐ返し、裏で新しい版を取りにいく。
importScripts('voice.js');
const CACHE = 'cq-v3';
const FILES = ['./', 'index.html', 'core.js', 'voice.js', 'game.js', 'manifest.webmanifest'];
const AUDIO = ['bgm_title_loop', 'bgm_scroll_loop', 'jingle_clear', 'se_drum', 'se_chest', 'se_monster', 'se_levelup', 'song_miku_20', 'song_miku_72', 'song_miku', 'song_rock',
  ...Object.keys(VOICE).map(k => 'v/' + k), ...[...Array(36).keys()].map(i => 'v/d' + i * 10), ...[...Array(16).keys()].map(i => 'v/h' + i)].map(n => `audio/${n}.mp3`);
// 音は取りそこねたら1回やり直す。それでもだめでも、ゲーム本体の保存は成功させる（無い音は電子音と読み上げが代わりをする）
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => Promise.allSettled(AUDIO.map(u => c.add(u).catch(() => c.add(u)))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
