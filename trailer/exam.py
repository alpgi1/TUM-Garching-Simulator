"""Camera inserts of the actual PGdP editor. The panel runs its own tests on screen."""

import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
from timeline import CLICK, FAIL, PASS, TAKES, TYPE, H, L, W

base = "http://127.0.0.1:5391/"
html = Path("index.html").read_text().split("<body>")[0] + "<body></body></html>"
out = TAKES / ("tests" if "--sample" in sys.argv else "code")
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"))
    p = browser.new_page(viewport={"width": W, "height": H})
    p.route(base, lambda r: r.fulfill(body=html, content_type="text/html"))
    p.goto(base)
    p.add_style_tag(
        content="""
        * {transition:none!important;animation:none!important}
        #pgdp {padding:0;perspective:2200px;background:#02080b}
        #pgdp .panel {position:relative;display:block;width:780px;max-height:none;overflow:visible;
          border-radius:0;box-shadow:0 0 0 8px #081019,0 0 0 10px #2c3940}
        #pgdp aside,#pgdp .pg-output:not([data-state=won]):not([data-state=fail]),#pgdp .pg-output[data-state=won] p,#pgdp .pg-reset,#pgdp .pg-close {display:none}
        #pgdp .pg-editor {font-size:22px;line-height:1.75;min-height:178px;padding:31px 0}
        #pgdp .pg-work {background:#0b1c24;height:369px}
        #pgdp header {font:700 22px/1.3 DM;height:62px;background:#102633}
        #pgdp header b {font:inherit}
        #pgdp header b:before {content:"PGdP   /  ";color:#eabb72;white-space:pre}
        #pgdp .pg-input code::after {content:"";border-right:2px solid #fff4bf}
        #pgdp .pg-output[data-state=won] {background:#0d333c;min-height:156px}
        #pgdp .pg-output strong {font:700 30px/3.6 DM!important}
        #pgdp .pg-stamp {rotate:-4deg;width:136px;height:136px;font-size:37px}
        #pgdp .pg-output[data-state=fail] {background:#4b1d23;display:flex;gap:17px;height:66px;align-items:center}
        #pgdp .pg-output[data-state=fail] strong {font:700 21px DM!important;color:#ffaaa0}
        #pgdp .pg-output[data-state=fail] p {font:500 19px DM!important;color:#fff}
        #pgdp .pg-stamp small {font-size:17px}
        #pgdp .pg-work:has(.pg-stamp) footer {display:none}
    """
    )
    p.evaluate("""async () => {
        const {Panels}=await import('/src/ui/panel.js');
        const {pgdp}=await import('/src/autumn/pgdp.js');
        const {reservations}=await import('/src/autumn/connected.js');
        const ui={panels:new Panels({input:{on(){},block(){}}})};
        pgdp({ui,connected:reservations()}).open();
        window.panel=document.querySelector('#pgdp .panel');
        window.field=panel.querySelector('textarea');
        window.send=panel.querySelector('.pg-submit');
        await document.fonts.ready;
    }""")
    p.evaluate("""()=>{
       window.point=document.createElement('div');
       point.innerHTML='<svg width="38" height="53" viewBox="0 0 28 39"><path d="M2 2L24 23L15 23L21 34L15 37L10 25L2 32Z" fill="white" stroke="#111" stroke-width="2"/></svg>';
       point.style.cssText='position:fixed;inset:0 auto auto 0;z-index:9999;pointer-events:none';
       document.querySelector('#pgdp').appendChild(point);
    }""")
    for n in range(L["code"]):
        p.evaluate(
            """([n,bad,start,end,click,pass])=>{
          const solution='return Math.max(0, seats - students);';
          const ease=(a,b)=>{const u=Math.max(0,Math.min(1,(n-a)/(b-a)));return u*u*(3-2*u)};
          if(n===bad) send.click();
          if(n>=start && n<=end){
            field.value=solution.slice(0,Math.round((n-start)*solution.length/(end-start)));
            field.dispatchEvent(new Event('input',{bubbles:true}));
            panel.querySelector('.pg-output').dataset.state='';
          }
          if(n===pass)send.click();
          const move=ease(start,end+4),hit=ease(pass-1,pass+7);
          let z=2.19+.193*move-.17*hit, x=42-23*move-16*hit, y=32+10*move-78*hit;
          if(n>=bad&&n<start){z=2.31+.05*ease(bad,start);y=-73;x=24}
          panel.style.transform='translate('+x+'px,'+y+'px) rotateY('+(-4+4*move)+'deg) rotateZ('+(-1.3+1.6*move-.8*hit)+'deg) scale('+z+')';
          send.style.transform='scale('+(1-.13*ease(click-2,click)+.13*ease(click,click+3))+')';
          const box=send.getBoundingClientRect(), u=ease(end-5,click-1);
          point.style.display=(n>=end-5&&n<pass)?'block':'none';
          point.style.left=box.left+box.width*.58-382*(1-u)+'px';
          point.style.top=box.top+box.height*.55-269*(1-u)+'px';
        }""",
            [n, FAIL, *TYPE, CLICK, PASS],
        )
        if n == FAIL:
            assert p.locator("[data-state=fail]").count() == 1
            print(p.locator(".pg-output").text_content(), flush=True)
        if "--sample" not in sys.argv or n in [0, 9, 29, 52, 63, 80]:
            p.screenshot(path=out / f"{n:04}.jpg", quality=99, caret="hide")
    assert "10/10" in p.locator(".pg-stamp").inner_text()
    print(p.locator(".pg-output").text_content())
    browser.close()
