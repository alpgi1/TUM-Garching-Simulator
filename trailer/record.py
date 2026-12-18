"""Feed lines of SHOT FIRST-LAST through stdin, see trailer/README.md."""

import base64
import os
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright


def log(*args):
    print(round(time.monotonic() - start, 1), *args, flush=True)


def record(page, line, out):
    shot, spec, *rest = line.split()
    nums = []
    for field in spec.split(","):
        first, _, last = field.partition("-")
        nums.extend(range(int(first), int(last or first) + 1))
    if not nums or nums != sorted(set(nums)) or nums[0] < 0:
        raise ValueError("Specify increasing frame numbers")
    dest = out / (rest[0] if rest else shot)
    dest.mkdir(exist_ok=True)
    log("Start", shot, len(nums))
    page.evaluate(
        """async ([script,id])=>{
        window.reel?.clear();
        const m=await import('/trailer/director.js?v='+script);
        window.reel=await m.director(sim,id);
    }""",
        [time.time(), shot],
    )
    for i, f in enumerate(nums):
        info, data = page.evaluate("n=>reel.capture(n)", f)
        (dest / f"{f:04}.jpg").write_bytes(base64.b64decode(data))
        if i % 12 == 0 or len(nums) < 12:
            log(shot, f, info)
    log("Done", shot)


def film(pw, out):
    out.mkdir(exist_ok=True, parents=True)
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),
        args=[
            "--use-gl=angle",
            "--use-angle=" + os.getenv("ANGLE", "gl-egl"),
            "--enable-unsafe-swiftshader",
            "--ignore-gpu-blocklist",
            "--disable-background-timer-throttling",
        ],
    )
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    page.set_default_timeout(300000)
    page.add_init_script("""Object.defineProperty(window,'sim',{
        configurable:true, set(v){
            Object.defineProperty(window,'sim',{value:v,configurable:true});
            queueMicrotask(()=>v.app.renderer.setAnimationLoop(null));
        }
    })""")
    page.on("pageerror", lambda e: log(str(e)[:230], e.stack[:250]))
    page.on("console", lambda e: log(e.type, e.text[:170]) if e.type == "error" else None)
    page.goto(
        "http://127.0.0.1:5391/?debug&webgl&sound=0&dpr=1&quality=fixed&preset=low&clouds=0"
        + ("&t=17:38" if "--evening" in sys.argv else "")
    )
    page.wait_for_function(
        'window.sim || document.getElementById("loading")?.classList.contains("error")'
    )
    if not page.evaluate("!!window.sim"):
        raise RuntimeError(page.evaluate("document.body.innerText"))
    log(page.evaluate("sim.where()"))
    page.add_style_tag(content="body > *:not(#app){display:none!important}")
    for line in sys.stdin:
        if line.strip() == "quit":
            break
        if line.strip():
            try:
                record(page, line, out)
            except Exception as error:
                if os.getenv("STRICT", "1") == "1":
                    raise
                log("Failed", str(error)[:800])
    browser.close()


if __name__ == "__main__":
    start = time.monotonic()
    with sync_playwright() as pw:
        film(pw, Path(sys.argv[1]))
