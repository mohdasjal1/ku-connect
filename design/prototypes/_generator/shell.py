import os
OUT_DIR = os.environ.get("KU_PROTO_OUT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"))  # reference generator; writes to ./out by default
import json
CSS = r'''
body{margin:0;background:#F7F3EA;color:#1E2A24;font:15px/23px "Inter Tight",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;min-width:0}
.d{font-family:"Bricolage Grotesque","Inter Tight",sans-serif}
a{color:#1F5B45}
button{font:inherit;color:inherit}
.meta{font-size:13px;line-height:18px;color:#56615B}
.lbl{font-size:12px;line-height:16px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#56615B}
.btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0 18px;border-radius:10px;font:600 15px "Inter Tight",sans-serif;text-decoration:none;border:0;cursor:pointer;white-space:nowrap}
.pri{background:#1F5B45;color:#fff}.sec{background:#FFFDF8;color:#1E2A24;border:1px solid #948A78}.ghost{background:transparent;color:#1F5B45}
.sm{min-height:36px;padding:0 12px;font-size:14px}
.card{background:#FFFDF8;border:1px solid #E2DACB;border-radius:10px;box-shadow:0 1px 0 #E2DACB,0 2px 0 #E2DACB}
.inp{width:100%;min-height:44px;padding:0 14px;border:1px solid #948A78;border-radius:10px;background:#FFFDF8;font:16px "Inter Tight",sans-serif;color:#1E2A24}
.av{width:36px;height:36px;flex:none;border-radius:999px;background:#DCEBE3;color:#1F5B45;font-weight:700;font-size:13px;display:inline-grid;place-items:center}
.av.s{width:28px;height:28px;font-size:11px}
.stamp{display:inline-block;font-family:"Bricolage Grotesque",sans-serif;font-weight:800;padding:1px 8px;background:#F5C842;border-radius:6px;transform:rotate(-2deg);box-shadow:inset 0 0 0 1.5px #1E2A24}
.tag{display:inline-flex;align-items:center;min-height:24px;padding:0 8px;border-radius:999px;background:#EFE9DC;font-size:12px;font-weight:600;color:#56615B}
.q{display:inline-flex;align-items:center;min-height:22px;padding:0 7px;border-radius:6px;background:#FCEFC0;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#1E2A24}
.ok{display:inline-flex;align-items:center;gap:4px;min-height:22px;padding:0 7px;border-radius:6px;background:#DCEBE3;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#1F5B45}
.pts{font-size:12px;font-weight:700;color:#1F5B45;background:#DCEBE3;border-radius:999px;padding:0 6px}
.post{display:grid;grid-template-columns:44px 1fr;gap:12px;padding:16px;text-decoration:none;color:#1E2A24}
.vote{display:flex;flex-direction:column;align-items:center;gap:0;padding-top:2px}
.vote button{width:40px;height:36px;border:1px solid #E2DACB;background:#FFFDF8;border-radius:10px;display:grid;place-items:center;cursor:pointer}
.vote b{font-size:14px;margin-top:2px}
.vote.on button{background:#1F5B45;border-color:#1F5B45}
.vote.on button svg{stroke:#fff}
.ptitle{font-weight:600;font-size:17px;line-height:24px;margin:2px 0 4px}
.who{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px;line-height:18px;color:#56615B}
.who b{color:#1E2A24;font-weight:600}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.sk{background:linear-gradient(90deg,#EFE9DC 0,#F7F3EA 50%,#EFE9DC 100%);background-size:200% 100%;animation:sh 1.2s linear infinite;border-radius:6px}
@keyframes sh{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.sk{animation:none}}
.state{text-align:center;padding:40px 20px}
.state svg{margin-bottom:8px}
.seg{display:inline-flex;padding:3px;background:#EFE9DC;border-radius:10px;gap:2px}
.seg a,.seg span{min-height:36px;display:inline-flex;align-items:center;padding:0 14px;border-radius:8px;font-weight:600;font-size:14px;color:#56615B;text-decoration:none}
.seg .on{background:#FFFDF8;color:#1E2A24;box-shadow:0 1px 0 #E2DACB}
.tabs{display:flex;gap:4px;border-bottom:1px solid #E2DACB}
.tabs a{min-height:44px;display:inline-flex;align-items:center;padding:0 14px;font-weight:600;color:#56615B;text-decoration:none;border-bottom:3px solid transparent;margin-bottom:-1px}
.tabs a.on{color:#1E2A24;border-color:#1F5B45}
/* shell */
.app{display:flex;flex:1}
.side{width:248px;flex:none;border-right:1px solid #E2DACB;background:#EFE9DC;padding:20px 12px;display:flex;flex-direction:column;gap:2px}
.side a.it{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;border-radius:10px;color:#1E2A24;text-decoration:none;font-weight:500}
.side a.it.on{background:#FFFDF8;color:#1F5B45;font-weight:700;box-shadow:0 1px 0 #E2DACB}
.side a.it.on svg{stroke:#1F5B45}
.side .sub{font-size:14px;min-height:38px;color:#56615B}
.soon{margin-left:auto;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#FFFDF8;border:1px solid #E2DACB;border-radius:6px;padding:0 5px;color:#56615B}
.main{flex:1;display:flex;flex-direction:column;min-width:0}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 32px;border-bottom:1px solid #E2DACB;background:#F7F3EA;position:sticky;top:0;z-index:3}
.top .wm{display:none}
.ib{position:relative;width:44px;height:44px;border-radius:10px;border:1px solid #E2DACB;background:#FFFDF8;display:grid;place-items:center;text-decoration:none}
.cnt{position:absolute;top:-5px;right:-5px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#A8372A;color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;border:2px solid #F7F3EA}
.page{padding:28px 32px 48px;max-width:1180px;width:100%}
.tabbar{display:none}
@media (max-width:959px){
 .side{display:none}
 .top{padding:8px 16px}
 .top .wm{display:block}
 .top .crumb{display:none}
 .page{padding:16px 16px 96px}
 .tabbar{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;position:fixed;left:0;right:0;bottom:0;height:64px;background:#FFFDF8;border-top:1px solid #E2DACB;z-index:5}
 .tabbar a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:600;color:#56615B;text-decoration:none;border-top:3px solid transparent}
 .tabbar a.on{color:#1F5B45;border-color:#1F5B45}
 .tabbar a.on svg{stroke:#1F5B45}
 .dk{display:none !important}
}
@media (min-width:960px){.ph{display:none !important}}
/* prototype state bar */
.bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px 32px;background:#1E2A24;color:#F7F3EA;font-size:13px}
.bar label{padding:3px 10px;border-radius:999px;border:1px solid #56615B;cursor:pointer}
@media (max-width:959px){.bar{padding:8px 16px}.bar b{width:100%}}
.st{position:absolute;opacity:0;pointer-events:none}
.v{display:none}
'''
I = {
 'home':'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
 'batch':'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.6c2.7.2 4.6 1.9 5.3 4.9"/>',
 'walls':'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
 'trip':'<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 17v3M16 17v3"/>',
 'more':'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
 'msg':'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
 'up':'<path d="M12 19V5M6 11l6-6 6 6"/>',
 'reply':'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v4"/>',
 'flag':'<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
 'search':'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 'plus':'<path d="M12 5v14M5 12h14"/>',
 'check':'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 'book':'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7"/>',
 'user':'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
 'alert':'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
 'wifi':'<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
 'pin':'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 'dots':'<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
 'back':'<path d="M15 5l-7 7 7 7"/>',
 'x':'<path d="M6 6l12 12M18 6L6 18"/>',
 'edit':'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
}
def ic(n,s=20,c='#1E2A24',w=1.9,extra=''):
    return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" {extra}>{I[n]}</svg>'

def L(base, phone):
    return base.replace('.dc.html','-phone.dc.html') if phone else base

def shell(title, active, crumb, body, states, phone, links, size, admin=False):
    """links: dict name->desktop filename; states: list of (id,label)"""
    lk = lambda k: L(links.get(k,'#'), phone) if links.get(k,'#')!='#' else '#'
    navs=[('home','Home','home'),('batch','My batch','batch'),('walls','Walls','walls'),('trip','Trip','trip'),('more','More','more')]
    if admin: navs=[('a_users','Users','user'),('a_reports','Reports','flag'),('a_guide','Guide pages','book')]
    side=''.join(f'<a class="it{" on" if k==active else ""}" href="{lk(k)}">{ic(i)}{t}</a>' for k,t,i in navs)
    if admin: side+='<div class="meta" style="padding:16px 12px">Signed in as Admin</div>'
    else: side+='<div class="lbl" style="padding:16px 12px 6px">More</div>'
    if not admin: side+=f'<a class="it sub" href="{lk("guide")}">{ic("book",18,"#56615B")}First things first</a>'
    if not admin: side+=f'<a class="it sub" href="{lk("profile")}">{ic("user",18,"#56615B")}Profile</a>'
    for s in ([] if admin else ['Events','Marketplace','Lost and found','Student deals']):
        side+=f'<a class="it sub" href="{lk("soon")}">{s}<span class="soon">Soon</span></a>'
    tab=''.join(f'<a class="{"on" if k==active else ""}" href="{lk(k)}">{ic(i,22,"#56615B")}{t}</a>' for k,t,i in navs)
    radios=''.join(f'<input type="radio" name="st" id="S{i}" class="st"{" checked" if n==0 else ""}>' for n,(i,_) in enumerate(states))
    bar=('<div class="bar"><b style="margin-right:6px">Prototype state</b>'+''.join(f'<label for="S{i}">{t}</label>' for i,t in states)+'</div>') if len(states)>1 else ''
    scss=''.join(f'#S{i}:checked~.bar label[for=S{i}]{{background:#F5C842;color:#1E2A24;border-color:#F5C842}}#S{i}:checked~.app .v-{i}{{display:block}}#S{i}:checked~.app .vf-{i}{{display:flex}}#S{i}:checked~.app .vh-{i}{{display:none !important}}' for i,_ in states)
    w,h=size
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>KU Connect · {title}{" phone" if phone else ""}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Inter+Tight:wght@400;500;600;700&display=swap">
<style>{CSS}{scss}</style>
</helmet>
<div style="min-height:100vh;display:flex;flex-direction:column">
{radios}
{bar}
<div class="app">
<nav class="side" aria-label="Main">
<a href="{lk("home")}" class="d" style="font-weight:800;font-size:22px;color:#1E2A24;text-decoration:none;padding:4px 12px 20px">KU<span style="color:#1F5B45">Connect</span></a>
{side}
<div style="margin-top:auto;padding:16px 12px 0" class="meta">Not an official University of Karachi service.</div>
</nav>
<div class="main">
<header class="top">
<a href="{lk("home")}" class="d wm" style="font-weight:800;font-size:20px;color:#1E2A24;text-decoration:none">KU<span style="color:#1F5B45">Connect</span></a>
<div class="crumb meta" style="font-size:14px">{crumb}</div>
<div class="row" style="gap:10px"><a class="ib" href="{lk("msgs")}" aria-label="Messages, 2 new requests">{ic("msg")}<span class="cnt">2</span></a><a href="{lk("profile")}" class="av dk" style="text-decoration:none" aria-label="Your profile">HK</a></div>
</header>
<main class="page">
{body}
</main>
</div>
<nav class="tabbar" aria-label="Main">{tab}</nav>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
def write(name, title, active, crumb, body_fn, states, links, dh, ph_h=844):
    for phone in (False, True):
        b=body_fn(phone)
        fn=L(name,phone)
        open(OUT_DIR+'/'+fn,'w').write(shell(title,active,crumb,b,states,phone,links,(390,ph_h) if phone else (1280,dh)))
