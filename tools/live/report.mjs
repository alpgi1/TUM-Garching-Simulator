// Server-rendered HTML. Only allowlisted labels and aggregate numbers are
// interpolated. No login key, session id, raw URL or page input is rendered.
const hour = 3600000;
const format = new Intl.NumberFormat('tr-TR');
const num = n => format.format(n || 0);
const percent = (a, b) => b ? '%' + Math.round(100 * (a || 0) / b) : '—';
const clock = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
const date = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Berlin', day: '2-digit', month: 'short' });
const notes = {
  memory: 'Geçici kayıt · Sunucu uyuduğunda veya yeniden başladığında sayılar sıfırlanabilir.',
  error: 'Yedekleme doğrulanamadı. Geçici verileri indir ve bağlantı ayarlarını kontrol et.',
  loading: 'Şifreli yedek yükleniyor. Sayılar henüz eksik olabilir.',
  ready: 'Şifreli kayıt açık · Son 30 günün sayıları dakikada bir yedeklenir.',
};
const css = `
*{box-sizing:border-box}body{margin:0;color:#142e42;background:#f4f5f1;font:16px/1.42 system-ui,sans-serif;font-variant-numeric:tabular-nums}
main{width:min(1120px,92%);margin:0 auto 60px}header,.row,nav,.line{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
header{padding:24px 0;border-bottom:1px solid #bec8cb}strong{letter-spacing:.09em;font-size:13px}strong::before{content:"";display:inline-block;width:24px;height:13px;margin-right:10px;transform:skew(-22deg);background:repeating-linear-gradient(90deg,#106963 0 6px,transparent 6px 9px)}
a,button{font:inherit;color:#155f5a;font-weight:600;text-underline-offset:4px;cursor:pointer}button{border:0;background:none;padding:0}nav{font-size:14px}
h1{font-size:clamp(30px,5vw,52px);letter-spacing:-.055em;line-height:1.08;margin:0 0 10px}h2{font-size:19px;margin:0;letter-spacing:-.02em}
p,small{color:#536876;margin:0}small{font-size:13px}.row{margin:38px 0 26px}.tabs{gap:4px;display:flex;font-size:14px}
.tabs a{padding:8px 12px;text-decoration:none;border-radius:5px}.tabs [aria-current],.login button{background:#142e42;color:white}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:#375564;border-radius:12px;overflow:hidden}
.stat{background:#142e42;color:white;padding:24px}.stat small{color:#bccdd5}.stat b{display:block;font-size:clamp(26px,4vw,42px);letter-spacing:-.04em}
.stat:first-child{background:#106963}.stat:first-child small{color:#dcf2eb}
section{background:white;padding:24px;border:1px solid #d6dddf;border-radius:12px;margin-top:16px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.line{margin:16px 0 5px;font-size:15px}.line b{margin-left:auto}
.track{height:5px;background:#ecf0ed;border-radius:4px;overflow:hidden}.track i,.bars i{display:block;background:#168078;height:100%;border-radius:3px}
.bars{display:flex;gap:clamp(3px,1vw,13px);align-items:end;height:144px;border-bottom:1px solid #cad3d2;margin:16px 0 6px;background:repeating-linear-gradient(transparent 0 35px,#eef0ed 35px 36px)}
.bars div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:end;text-align:center;min-width:0;font-size:12px}
.bars i{background:#37637f;border-radius:3px 3px 0 0;min-height:2px}.bars div:last-child i{background:#da632d}
footer{margin:24px 0;font-size:14px}footer p{margin-top:8px}.login{max-width:420px;margin:12vh auto 0;padding:32px}
.login h1{font-size:32px;margin-bottom:24px}input,.login button{padding:13px;width:100%;border-radius:6px;font-size:17px}
input{margin:8px 0 16px;border:1px solid #92a4af}.login p{margin-top:14px;font-size:14px}[role=alert]{color:#a23413}
@media(max-width:720px){header,.row{margin:0;padding:19px 0}nav{gap:12px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.cols{display:block}
section,.stat{padding:16px}.tabs a{padding:8px}.bars span{display:none}.stat{font-size:14px}.stat small{font-size:12px}.login{padding:24px}}
`;
function page(content, nav = '') {
  return `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Garching · İstatistikler</title><style>${css}</style><main><header><strong>GARCHING / KAMPÜS</strong>${nav}</header>${content}</main></html>`;
}
export function signin(error = '') {
  return page(`<section class="login"><h1>Yönetici girişi</h1><form action="/analytics/login" method="post">
    <label>Erişim anahtarı<input name="key" type="password" required maxlength="128" autocomplete="current-password"></label>
    <button>Paneli aç</button></form>${error ? '<p role="alert">' + error + '</p>' : ''}
    <p>Bu oturum 30 dakika sonra sona erer.</p></section>`);
}
export function dashboard({ buckets, active, time, period, storage }) {
  const options = [['today','Bugün'], ['24h','24 saat'], ['7d','7 gün'], ['30d','30 gün']];
  const selected = options.some(([key]) => key === period) ? period : 'today';
  const hours = selected === '7d' ? 168 : selected === '30d' ? 720 : 24;
  const now = Math.floor(time / hour);
  const total = {};
  const chart = [];
  const step = hours / 24;
  for (let x = 0; x < hours; x++) {
    const h = now - hours + 1 + x;
    if (selected === 'today' && date.format(h * hour) !== date.format(time)) continue;
    if (x % step === 0) chart.push({ time: h * hour, opens: 0 });
    const bucket = buckets[h] || {};
    chart.at(-1).opens += bucket.opens || 0;
    for (const [k,v] of Object.entries(bucket)) total[k] = (total[k] || 0) + v;
  }
  const max = Math.max(0, ...chart.map(b => b.opens));
  const label = t => (step > 1 ? date.format(t) + ' · ' : '') + clock.format(t);
  const average = total.play ? Math.round(total.seconds / total.play) : null;
  const stat = (title, value, note) => `<div class="stat">${title}<b>${value}</b><small>${note}</small></div>`;
  function bars(labels) {
    const sorted = Object.entries(labels).sort(([a],[b]) => (total[b] || 0) - (total[a] || 0));
    return sorted.map(([k,text]) => `<div class="line"><span>${text}</span><b>${num(total[k])}</b></div>
      <div class="track"><i style="width:${100 * (total[k] || 0) / (total.play || 1)}%"></i></div>`).join('');
  }
  return page(`<div class="row"><div><h1>Kampüs trafiği</h1><p>${date.format(time)} · Berlin saatiyle ${clock.format(time)}</p></div>
    <div class="tabs">${options.map(([key,text]) => `<a href="?period=${key}"${key === selected ? ' aria-current="page"' : ''}>${text}</a>`).join('')}</div></div>
    <div class="grid">${stat('Şu an oyunda',num(active),'Son 45 saniye')}
      ${stat('Açılış',num(total.opens),num(total.touch) + ' dokunmatik cihaz')}
      ${stat('Oyuna giriş',num(total.play),percent(total.play,total.opens) + ' giriş oranı')}
      ${stat('Ortalama süre',average === null ? '—' : Math.floor(average / 60) + ' dk ' + average % 60 + ' sn','Etkin oyun süresi')}</div>
    <section><div class="row" style="margin:0"><h2>Sayfa açılışları</h2><small>${step} saatlik aralıklar · En yüksek ${num(max)}</small></div>
    <div class="bars">${chart.map(b => `<div title="${label(b.time)} · ${num(b.opens)}"><span>${b.opens ? num(b.opens) : ''}</span><i style="height:${b.opens * 78 / (max || 1)}%"></i></div>`).join('')}</div>
    <div class="row" style="margin:0"><small>${label(chart[0].time)}</small><small>Şimdi</small></div></section>
    <div class="cols"><section><h2>LinkedIn</h2><div class="line">${num(total.linkedin)} açılış · ${num(total.linkedinPlay)} oyuna giriş<b>${percent(total.linkedinPlay,total.linkedin)}</b></div>
    <small>Yönlendirme veya bağlantı etiketi görülebilenler</small></section>
    <section><h2>Dokunmatik cihazlar</h2><div class="line">${num(total.touch)} açılış · ${num(total.touchPlay)} oyuna giriş<b>${percent(total.touchPlay,total.touch)}</b></div>
    <small>Tüm cihazlarda ${num(total.failed)} oturumda 3D yükleme hatası</small></section></div>
    <div class="cols"><section><h2>Oyunda neler yapıldı?</h2>
    ${bars({swing:'Ağla sallanma',bike:'Bisiklet',slide:'MI kaydırağı',online:'Çok oyunculu mod',exam:'PGdP teslimi',passed:'PGdP başarısı'})}</section>
    <section><h2>Kampüs durakları</h2>${bars({mw:'MW',mi:'MI',u6:'U6',mensa:'Mensa',galileo:'Galileo',lrz:'LRZ',chemie:'Kimya',studitum:'StudiTUM'})}</section></div>
    <footer><b>${notes[storage]}</b><p>Her yenileme yeni bir açılıştır. Aynı oturumdaki her etkinlik ve durak bir kez sayılır. Sayılar açılış saatine yazılır. Gizlilik sinyali gönderen tarayıcılar ölçüme katılmaz.</p></footer>`,
    `<nav><a href="?period=${selected}">Yenile</a><a href="/analytics/export">Verileri indir</a>
      <form method="post" action="/analytics/logout"><button>Çıkış</button></form></nav>`);
}
