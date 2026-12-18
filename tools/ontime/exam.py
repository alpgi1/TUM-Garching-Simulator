"""Camera inserts of the actual PGdP editor. The panel runs its own tests on screen."""

import os
import sys
from pathlib import Path

from edit import FRAMES, LENGTH, START, SUBMIT, H, W
from playwright.sync_api import sync_playwright

base = "http://127.0.0.1:5391/"
html = Path("index.html").read_text().split("<body>")[0] + "<body></body></html>"
out = FRAMES / ("tests" if "--sample" in sys.argv else "exam")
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
        #pgdp aside,#pgdp .pg-output p,#pgdp .pg-output:not([data-state=won]),#pgdp .pg-reset,#pgdp .pg-close {display:none}
        #pgdp .pg-editor {font-size:22px;line-height:1.75;min-height:178px;padding:31px 0}
        #pgdp .pg-work {background:#0b1c24;height:369px}
        #pgdp header {font:700 22px/1.3 DM;height:62px;background:#102633}
        #pgdp header b {font:inherit}
        #pgdp header b:before {content:"PGdP   /  ";color:#eabb72;white-space:pre}
        #pgdp .pg-input code::after {content:"";border-right:2px solid #fff4bf}
        #pgdp .pg-output[data-state=won] {background:#0d333c;min-height:156px}
        #pgdp .pg-output strong {font:700 30px/3.6 DM!important}
        #pgdp .pg-stamp {rotate:-4deg;width:136px;height:136px;font-size:37px}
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
    for n in range(LENGTH["exam"]):
        p.evaluate(
            """([n,submit])=>{
          const solution='return Math.max(0, seats - students);';
          const ease=(a,b)=>{const u=Math.max(0,Math.min(1,(n-a)/(b-a)));return u*u*(3-2*u)};
          if(n>=6 && n<=36){
            field.value=solution.slice(0,Math.round((n-6)*solution.length/30));
            field.dispatchEvent(new Event('input',{bubbles:true}));
          }
          if(n===submit)send.click();
          const move=ease(-5,38),hit=ease(submit-1,submit+7),settle=ease(submit+1,submit+27);
          const z=2.26+.17*move-.15*hit+.035*settle;
          const x=44-23*move-16*hit;
          const y=32+10*move-72*hit-26*settle;
          panel.style.transform='translate('+x+'px,'+y+'px) rotateY('+(-4+4*move)+'deg) rotateZ('+(-1.3+1.6*move-.8*settle)+'deg) scale('+z+')';
          send.style.transform='scale('+(1-.15*ease(submit-3,submit))+')';
        }""",
            [n, SUBMIT - START["exam"]],
        )
        if "--sample" not in sys.argv or n in [0, 20, 39, 46, 54, 69]:
            p.screenshot(path=out / f"{n:04}.jpg", quality=99, caret="hide")
    assert "10/10" in p.locator(".pg-stamp").inner_text()
    print(p.locator(".pg-output").text_content())
    browser.close()
