"""Shoot the real practice panel and the closing title at 24 fps."""
from base64 import b64encode
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright
from cut import SHOTS

lengths = dict(SHOTS)

root = Path(sys.argv[1])
samples = '--samples' in sys.argv
base = 'http://127.0.0.1:5391/'
html = Path('index.html').read_text().split('<body>')[0] + '<body></body></html>'


def photograph(page, name, frames, keyframes, script):
    folder = root / name
    folder.mkdir(exist_ok=True, parents=True)
    page.evaluate('document.fonts.ready')
    for n in range(frames):
        page.evaluate(script, n)
        if not samples or n in keyframes:
            page.screenshot(path=folder / f'{n:04}.jpg', quality=98, caret='hide')
    print(name, flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH', '/usr/bin/chromium'))
    p = browser.new_page(viewport={'width': 1280, 'height': 720})
    p.route(base, lambda r: r.fulfill(body=html, content_type='text/html'))
    p.goto(base)
    bg = b64encode((root / 'lab/0024.jpg').read_bytes()).decode()
    p.add_style_tag(content='body{background:center/cover url(data:image/jpeg;base64,'+bg+')}')
    p.add_style_tag(content="""
        * {transition:none!important;animation:none!important}
        #pgdp {padding:0;perspective:1600px;backdrop-filter:blur(15px)}
        #pgdp .panel {position:relative;max-height:none;overflow:visible;
          box-shadow:0 0 0 10px #09131d,0 6px 0 13px #344756,0 30px 70px #000b}
        #pgdp .pg-editor {font-size:20px}
        #pgdp .pg-brief small {font-size:13px}
        #pgdp .panel aside,#pgdp .panel header,#pgdp .panel footer {overflow:hidden}
        #pgdp aside {border-radius:20px 0 0 20px}
        #pgdp header {border-radius:0 20px 0 0}
        #pgdp footer {border-radius:0 0 20px 0}
        #pgdp .pg-output {height:118px}
        #pgdp .pg-output p {font-size:16px}
        #pgdp .pg-input code::after {content:"";border-right:2px solid #fff4bf}
        #pgdp .pg-stamp {rotate:-8deg}
        #pointer {position:absolute;width:25px;z-index:5;pointer-events:none;
          filter:drop-shadow(0 3px 4px #001c29a8)}
    """)
    p.evaluate("""async () => {
        const {Panels}=await import('/src/ui/panel.js');
        const {pgdp}=await import('/src/autumn/pgdp.js');
        const {reservations}=await import('/src/autumn/connected.js');
        const ui={panels:new Panels({input:{on(){},block(){}}})};
        pgdp({ui,connected:reservations()}).open();
        window.panel=document.querySelector('#pgdp .panel');
        window.field=panel.querySelector('textarea');
        window.send=panel.querySelector('.pg-submit');
        panel.insertAdjacentHTML('beforeend','<svg id="pointer" viewBox="0 0 28 36"><path d="M2 2L25 20H15L20 31L14 34L9 23L2 30Z" stroke="#092434" stroke-width="2" fill="#fffdf3"/></svg>');
        await document.fonts.ready;
    }""")
    photograph(p, 'exam', lengths['exam'], [0, 15, 41, 58, 70, 72, 81, 95], """n=>{
        const solution='return Math.max(0, seats - students);';
        const ease=(a,b)=>{const u=Math.max(0,Math.min(1,(n-a)/(b-a)));return u*u*(3-2*u)};
        if(n===4)field.select();
        if(n>=7&&n<65){
           field.value=solution.slice(0,Math.floor((n-7)*solution.length/55));
           field.dispatchEvent(new Event('input',{bubbles:true}));
        }
        const push=ease(-3,50), pull=ease(51,72), stamp=ease(72,79);
        const zoom=1.12+push*.48-pull*.41+stamp*.32;
        const x=-246*push+pull*196-211*stamp;
        const y=95*push-95*pull-92*stamp;
        panel.style.transform='translate('+x+'px,'+y+'px) rotateY('+(-6+push*7-pull*2)+'deg) rotateZ('+(-1.6+push*2.7-pull*1.1)+'deg) scale('+zoom+')';
        pointer.style.left=655+305*ease(52,70)+'px';
        pointer.style.top=166+(panel.offsetHeight-212)*ease(52,70)+'px';
        pointer.style.opacity=ease(50,56)-ease(72,75);
        send.style.transform='scale('+(1-.13*ease(69,72))+')';
        if(n===72)send.click();
        if(n>=72)document.querySelector('.pg-stamp').style.transform='scale('+(1+.8*(1-stamp))+')';
    }""")
    print(p.locator('.pg-output').inner_text(), flush=True)
    assert '10/10' in p.locator('.pg-output').inner_text()
    p.evaluate("document.body.innerHTML=''")
    p.add_style_tag(content="""
      body {background:radial-gradient(ellipse at 42% 38%,#184657,#0a2432);color:#fff7e2}
      main {position:fixed;inset:0;text-align:center;display:grid;align-content:center;justify-items:center}
      main svg {position:absolute;inset:0;height:100%}
      strong {font:575 184px/.98 Fraunces;letter-spacing:-.075em;padding-right:15px}
      b {font:750 24px/1 DM;letter-spacing:.42em;color:#ffca76;margin:38px 0 26px 13px}
      footer {position:absolute;bottom:0;left:0;right:0;font:500 15px/1.35 DM;color:#b1c7c7;
        background:#0b2836;padding:14px 0 16px}
      footer div {color:#fff7e2;font:500 18px/1.45 DM;margin-bottom:4px}
      span {color:#ffb955}
    """)
    p.evaluate("""async ()=>{
      document.body.innerHTML='<main><svg viewBox="0 0 1280 720" fill="none" stroke-linecap="round"><path stroke="#265869" stroke-width="23" d="M -35 423 Q 333 892 1101 530 T 1545 -20"/><path stroke="#347577" stroke-width="10" d="M -40 48 Q 510 817 1385 -2" transform="translate(-20 -242)"/><path stroke="#ffa758" stroke-width="8" d="M -34 479 C 475 693 1200 581 1320 48"/><circle fill="#ffbf6e" r="13"/></svg><strong>Garching<span>.</span></strong><b>CAMPUS SIMULATOR</b><footer><div>“Funkorama” by Kevin MacLeod (incompetech.com)　·　CC BY 4.0　·　creativecommons.org/licenses/by/4.0/　·　Edited excerpt</div>Bayerische Vermessungsverwaltung – www.geodaten.bayern.de (CC BY 4.0, Daten verändert)　·　© OpenStreetMap contributors (ODbL)</footer></main>';
      await document.fonts.ready;
    }""")
    photograph(p, 'title', lengths['title'], [0, 14, 47, 74, 113], """n=>{
        const logo=document.querySelector('strong'), sub=document.querySelector('b');
        const ease=(a,b)=>1-Math.pow(1-Math.min(1,Math.max(0,(n-a)/(b-a))),3);
        logo.style.transform='translateY('+((1-ease(-2,13))*82-4)+'px) scale('+(1+n*.00034)+')';
        sub.style.transform='translateY('+((1-ease(3,19))*25)+'px)';
        sub.style.opacity=ease(1,17);
        const path=document.querySelector('path:nth-child(3)'), dot=document.querySelector('circle');
        const l=path.getTotalLength(), travel=l*ease(-2,87);
        const pt=path.getPointAtLength(travel);
        path.style.strokeDasharray=travel+' '+(l+1);
        dot.setAttribute('cx',pt.x);
        dot.setAttribute('cy',pt.y);
    }""")
    browser.close()
