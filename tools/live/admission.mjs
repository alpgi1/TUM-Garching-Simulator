// A small, self-contained first response. Download the campus only after admission.
export function admissionPage(error = '') {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Garching · Closed beta</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f4efdf;color:#142f39;font:16px/1.5 system-ui,sans-serif;min-height:100svh;display:grid}
main{width:min(100%,1000px);padding:clamp(24px,5vw,58px);margin:auto}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font:600 12px/1.5 ui-monospace,monospace;letter-spacing:.09em;text-transform:uppercase}
header{border-bottom:2px solid;padding-bottom:16px}
article{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:8%;padding:46px 0}
svg{width:100%;display:block}
h1{font-size:clamp(40px,6vw,78px);font-weight:810;letter-spacing:-.07em;line-height:1;margin:0}
p{color:#3e5152;margin:16px 0 28px;max-width:34ch}
label{display:block;font-weight:680;font-size:14px}
input,button{display:block;font:inherit;width:100%;padding:14px;background:transparent;border:1px solid #52605c;border-radius:3px;margin:7px 0 12px;color:inherit}
input{font-family:ui-monospace,monospace}button{cursor:pointer;color:#fff;background:#123a42;border:none;font-weight:650}
button:hover{background:#205663}:focus-visible{outline:3px solid #c14a2e;outline-offset:3px}
footer{border-top:1px solid;padding-top:16px;font-weight:500;letter-spacing:.02em}
[role=alert]{display:block;color:#9c2e13;margin:0 0 12px}
@media(max-width:720px){article{display:flex;flex-direction:column;padding:24px 0;gap:22px}svg{height:clamp(120px,24svh,210px);object-fit:cover}form{width:100%}main{max-width:460px}p{margin:12px 0 22px}header,footer{font-size:10px}}
</style></head>
<body><main><header><span>Between lectures</span><span>Munich &nbsp; / &nbsp; U6</span></header>
<article>
<svg viewBox="0 0 400 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect width="400" height="440" fill="#b8d3ce"/><circle cx="291" cy="127" r="82" fill="#d54a24"/>
<path fill="#749d9c" d="M0 255l69-77 48 37 94-109 73 111 30-48 86 66v205H0"/>
<path fill="#e7e2cd" d="M75 440V239c0-40 368-40 368 0v201"/>
<path stroke="#142f39" fill="none" stroke-width="13" d="M77 238c0-36 360-36 360 0M99 238v-42c0-30 308-30 308 0v42"/>
<path d="M75 255c25-43 368-43 368-14" stroke="#f9f1d9" stroke-width="13" fill="none"/>
<path stroke="#293f48" stroke-width="9" stroke-dasharray="10 34" d="M97 287Q220 267 433 277M97 332Q220 312 433 322" fill="none"/>
<path d="M-5 129V440H29V129M-5 133L37 89 75 146Z" fill="#133b41"/>
<path fill="#345c55" d="M-41 427L21 188 87 427M28 431L102 271 151 431M278 430L344 211 440 430"/>
<path d="M0 381l400-6v65H0Z" fill="#163842"/>
<path stroke="#f4efdf" stroke-width="5" d="M160 440l36-60M270 440l-12-60"/>
</svg>
<form method="post">
<h1>Garching</h1>
<p>Meet your friends on campus. Enter the beta pass your host shared with you.</p>
<label for="pass">Beta pass</label>
<input type="password" id="pass" name="pass" required maxlength="96" spellcheck="false" autocomplete="current-password">
${error ? '<small role="alert">' + error + '</small>' : ''}
<button>Enter campus &nbsp; →</button>
</form>
</article><footer><span>Closed beta &nbsp; / &nbsp; 2–8 friends</span><span>Unofficial student project</span></footer>
</main></body></html>`;
}
