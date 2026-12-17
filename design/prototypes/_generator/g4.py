import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from shell import *
LINKS={'home':'Home.dc.html','batch':'Batch.dc.html','walls':'Walls.dc.html','msgs':'Messages.dc.html','trip':'Trip.dc.html','guide':'Guide.dc.html','more':'More.dc.html','profile':'Profile.dc.html','soon':'Soon.dc.html'}
def P(ph,f): return L(f,ph)
EXTRA='''<style>
.plate{width:72px;flex:none;text-align:center;padding:5px 2px;border-radius:6px;color:#fff;font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:14px;line-height:17px}
.plate span{display:block;font-family:"Inter Tight";font-size:9.5px;letter-spacing:.06em;font-weight:600}
.leg{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px dashed #E2DACB}
.src{font-size:12px;line-height:16px;color:#56615B}
.warn{color:#9A4A12;font-weight:700}
.opt{padding:16px 18px}
.opt.on{border:2px solid #1F5B45}
.tp{display:grid;grid-template-columns:400px 1fr;gap:20px;align-items:start}
.mapc{position:sticky;top:84px}
@media (max-width:959px){.tp{display:block}.mapc{position:static;margin-bottom:12px}}
.prose h2{font-family:"Bricolage Grotesque",sans-serif;font-size:21px;line-height:28px;margin:28px 0 8px}
.prose p,.prose li{font-size:16px;line-height:26px;max-width:68ch}
.step{display:grid;grid-template-columns:36px 1fr;gap:12px;padding:12px 0;border-top:1px solid #E2DACB}
.step b.n{width:32px;height:32px;border-radius:999px;background:#1F5B45;color:#fff;display:grid;place-items:center;font-size:14px}
</style>'''
def write4(name,title,active,crumb,fn,states,dh,ph_h=844):
    for ph in (False,True):
        open(OUT_DIR+'/'+L(name,ph),'w').write(shell(title,active,crumb,fn(ph),states,ph,LINKS,(390,ph_h) if ph else (1280,dh)).replace('</helmet>',EXTRA+'</helmet>'))

C={'chingchi':'#2D4F8A','bus':'#9A4A12','point':'#1F5B45'}
def leg(kind,label,title,src,mins,extra='',old=False):
    if kind=='walk':
        pl=f'<div class="plate" style="background:#FFFDF8;color:#1E2A24;box-shadow:inset 0 0 0 1.5px #56615B"><span>WALK</span>{label}</div>'
    else:
        pl=f'<div class="plate" style="background:{C[kind]}"><span>{kind.upper()}</span>{label}</div>'
    o=' · <span class="warn">may have changed</span>' if old else ''
    return f'<div class="leg">{pl}<div style="flex:1"><div style="font-weight:600;line-height:21px">{title}</div>{f"<div style=font-size:14px>{extra}</div>" if extra else ""}<div class="src">{src}{o}</div></div><b style="white-space:nowrap">{mins}</b></div>'
def strip(legs):
    return '<div class="row" style="gap:3px;flex-wrap:nowrap;margin-top:10px" aria-hidden="true">'+''.join(f'<span style="flex:{f};height:8px;border-radius:999px;background:{c}"></span>' for f,c in legs)+'</div>'
TO=[
 ("Fastest · 2 changes",'64 min','about Rs 100 + point fare',[(10,C['chingchi']),(14,C['bus']),(22,C['point']),(18,'#948A78')],
  leg('chingchi','Blk 13','Chingchi to Gulshan Chowrangi','Team survey · checked Dec 2026','10 min','From the Block 13 market stand · about Rs 60')+
  leg('bus','W-11','W-11 to NIPA Chowrangi','DAR Lab bus dataset · checked Oct 2024','14 min','Get off at NIPA · about Rs 40',True)+
  leg('point','9','Point 9, NIPA to Silver Jubilee Gate','KU point list · checked June 2025','22 min','Pickup 7:15 to 7:45 AM · fare to be confirmed')+
  leg('walk','18 min','Silver Jubilee Gate to UBIT','Team-measured · checked Dec 2026','18 min','Straight past the admin block, then left')),
 ("1 change",'66 min','about Rs 120 + point fare',[(18,C['chingchi']),(22,C['point']),(18,'#948A78')],''),
 ("No point bus · 1 change",'71 min','about Rs 100',[(10,C['chingchi']),(27,C['bus']),(22,'#948A78')],''),
]
def opts(ph,sel=0,back=False):
    out=''
    for i,(t,tm,fare,s,legs) in enumerate(TO):
        on=i==sel
        out+=f'''<article class="card opt{' on' if on else ''}"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="lbl" style="{'color:#1F5B45' if on else ''}">Option {i+1} · {t}</div><div class="d" style="font-size:26px;line-height:30px;font-weight:800;margin-top:2px">{tm}</div><div class="meta">{fare}</div></div>{'' if on else '<button class="btn sec sm">Show legs</button>'}</div>{strip(s)}{legs if on else ''}</article>'''
    return out
def mapbox(ph,back=False,out_area=False):
    nodes=[("Gulshan Blk 13","#2D4F8A"),("Gulshan Chowrangi","#9A4A12"),("NIPA Chowrangi","#1F5B45"),("Silver Jubilee Gate","#948A78"),("UBIT","#1E2A24")]
    if back: nodes=nodes[::-1]
    if out_area: nodes=[("Silver Jubilee Gate","#948A78"),("UBIT","#1E2A24")]
    n=len(nodes)
    pts=''.join(f'<g><circle cx="{70+i*(460/(n-1))}" cy="{110+(-40 if i%2 else 30)}" r="9" fill="#FFFDF8" stroke="{c}" stroke-width="4"/><text x="{70+i*(460/(n-1))}" y="{110+(-40 if i%2 else 30)+(-18 if i%2 else 30)}" text-anchor="middle" font-size="13" font-weight="600" fill="#1E2A24" font-family="Inter Tight">{t}</text></g>' for i,(t,c) in enumerate(nodes))
    path=' '.join(f'{"M" if i==0 else "L"}{70+i*(460/(n-1))} {110+(-40 if i%2 else 30)}' for i in range(n))
    return f'''<div class="card mapc" style="padding:0;overflow:hidden;border-radius:16px"><div style="background:#EFE9DC;background-image:radial-gradient(#E2DACB 1px,transparent 1px);background-size:18px 18px;overflow-x:auto"><svg viewBox="0 0 600 220" width="100%" style="display:block;min-width:300px" role="img" aria-label="Route sketch"><path d="{path}" fill="none" stroke="#1F5B45" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="{'0' if not out_area else '2 10'}"/>{pts}</svg></div><div class="meta" style="padding:8px 14px;border-top:1px solid #E2DACB">Route sketch. The built app shows this on an OpenStreetMap map.</div></div>'''
def form(ph,back=False,area="Gulshan-e-Iqbal, Block 13",dest="Computer Science (UBIT)"):
    seg=f'<div class="seg" role="radiogroup" aria-label="Direction" style="width:100%"><span class="{"" if back else "on"}" style="flex:1;justify-content:center">Home to KU</span><span class="{"on" if back else ""}" style="flex:1;justify-content:center">KU to home</span></div>'
    return f'''<div class="card" style="padding:16px;display:grid;gap:12px;margin-bottom:12px">{seg}
<label><span class="lbl" style="display:block;margin-bottom:4px">{'To' if back else 'From'}</span><span class="inp" style="display:flex;align-items:center;gap:8px">{ic("pin",18,"#1F5B45")}<span style="flex:1">{area}</span><span class="meta" style="color:#1F5B45;font-weight:600">Drop a pin</span></span></label>
<label><span class="lbl" style="display:block;margin-bottom:4px">{'From' if back else 'To'}</span><span class="inp" style="display:flex;align-items:center;justify-content:space-between">{dest}<span aria-hidden="true">▾</span></span></label></div>'''
def trip(ph):
    head='<div class="row" style="justify-content:space-between;margin-bottom:4px"><h1 class="d" style="margin:0;font-size:28px;line-height:34px;font-weight:800">Trip planner</h1></div><p class="meta" style="margin:0 0 16px;font-size:15px">Door to department: chingchi, bus, KU point and the walk from the gate.</p>'
    save=f'<div class="row" style="margin:12px 0"><button class="btn pri" style="flex:1">{ic("pin",18,"#fff")}Save as my trip</button></div>'
    saved=f'<div class="row" style="margin:12px 0;padding:12px 14px;border-radius:10px;background:#DCEBE3;color:#1F5B45;font-weight:600">{ic("check",18,"#1F5B45",2.4)}Saved. It shows on Home. Your home area stays private.</div>'
    visitor=f'<div class="card" style="margin:12px 0;padding:14px 16px;background:#FCEFC0;border-color:#F5C842"><b>Want to keep this trip?</b><div style="font-size:14px;margin:2px 0 10px">Sign up to save it. Your home area is never shown to other students.</div><a href="{P(ph,"Signup.dc.html")}" class="btn pri sm">Sign up to save</a></div>'
    note='<p class="meta" style="margin:12px 0 0">Times and fares are estimates. Legs checked in 2024 or earlier may have changed. Tell us on the general wall if something is wrong.</p>'
    outa=f'''<div class="card state" style="padding:28px 20px;text-align:left"><div class="row" style="gap:10px;margin-bottom:6px">{ic("alert",22,"#9A4A12",2.2)}<h2 class="d" style="margin:0;font-size:19px">We don't cover Korangi yet</h2></div><p style="margin:0 0 6px">Phase 1 covers Gulshan-e-Iqbal, Gulistan-e-Jauhar and North Nazimabad. Here's the part we do know: the walk from the gate.</p></div><article class="card opt on" style="margin-top:12px">{leg('walk','18 min','Silver Jubilee Gate to UBIT','Team-measured · checked Dec 2026','18 min','Straight past the admin block, then left')}<div style="border-top:1px dashed #E2DACB;padding-top:10px" class="meta">Coming from Maskan Gate instead? That walk is 12 min.</div></article>'''
    back_opts=f'''<article class="card opt on"><div class="lbl" style="color:#1F5B45">Option 1 · Fastest</div><div class="d" style="font-size:26px;line-height:30px;font-weight:800;margin-top:2px">68 min</div><div class="meta">about Rs 100 + point fare</div>{strip([(18,'#948A78'),(26,C['point']),(14,C['bus']),(10,C['chingchi'])])}{leg('walk','18 min','UBIT to Silver Jubilee Gate','Team-measured · checked Dec 2026','18 min')}{leg('point','9','Point 9, Silver Jubilee Gate to NIPA','KU point list · checked June 2025','26 min','Leaves from 1:30 PM, Monday to Friday · fare to be confirmed')}{leg('bus','W-11','W-11 to Gulshan Chowrangi','DAR Lab bus dataset · checked Oct 2024','14 min','',True)}{leg('chingchi','Blk 13','Chingchi to Block 13','Team survey · checked Dec 2026','10 min')}</article>'''
    sk='<div style="display:grid;gap:12px" aria-busy="true">'+'<div class="card opt"><div class="sk" style="height:12px;width:40%;margin-bottom:8px"></div><div class="sk" style="height:26px;width:30%;margin-bottom:10px"></div><div class="sk" style="height:8px"></div></div>'*3+'</div>'
    first=f'<div class="card state" style="padding:32px 20px">{ic("pin",32,"#1F5B45")}<h2 class="d" style="margin:6px 0;font-size:19px">Where are you coming from?</h2><p class="meta" style="margin:0;font-size:15px">Type your area or drop a pin. We plan every leg to your department.</p></div>'
    L1=lambda left,right: f'<div class="tp"><div>{left}</div><div>{right}</div></div>'
    return f'''{head}
<div class="vh-b vh-c vh-d vh-e vh-f vh-g">{L1(form(ph)+opts(ph)+save+note, mapbox(ph))}</div>
<div class="v v-b">{L1(form(ph,True)+back_opts+save+note, mapbox(ph,True))}</div>
<div class="v v-c">{L1(form(ph)+opts(ph)+saved+note, mapbox(ph))}</div>
<div class="v v-d">{L1(form(ph,dest="Pharmacy")+opts(ph).replace("Silver Jubilee Gate to UBIT","Silver Jubilee Gate to Pharmacy")+visitor+note, mapbox(ph))}</div>
<div class="v v-e">{L1(form(ph,area="Korangi, Sector 31")+outa, mapbox(ph,out_area=True))}</div>
<div class="v v-f">{L1(form(ph)+sk, mapbox(ph))}</div>
<div class="v v-g">{L1(form(ph,area='<span class=meta style="font-size:16px">Type an area, like Gulshan Block 13</span>')+first,'')}</div>'''
write4('Trip.dc.html','Trip planner','trip','Trip',trip,[('a','Home to KU'),('b','KU to home'),('c','Saved'),('d','Visitor'),('e','Area not covered'),('f','Loading'),('g','Before input')],1420)

PAGES=[("walk","Silver Jubilee Gate to UBIT on foot","18 min walk, step by step, with the landmarks to look for.","Getting around"),
 ("walk","Maskan Gate to Pharmacy and Science departments","Shorter walks if your point drops you at Maskan Gate.","Getting around"),
 ("food","Canteens worth the walk","What seniors actually eat, what it costs, and when it gets crowded.","Food"),
 ("book","Your first week checklist","Fee voucher copy, photos, ID card form, timetable, and who to ask.","Day one"),
 ("bus","How KU points work","Pickup windows, where they stop, and what happens if you miss one.","Getting around"),
 ("book","Library card and study spots","What to bring, opening hours, and quiet corners.","Day one")]
def guide(ph):
    icn={'walk':'pin','food':'home','book':'book','bus':'trip'}
    cards=''.join(f'<a href="{P(ph,"GuidePage.dc.html")}" class="card" style="padding:18px;text-decoration:none;color:#1E2A24;display:flex;gap:14px;align-items:flex-start"><span style="width:44px;height:44px;flex:none;border-radius:10px;background:#DCEBE3;display:grid;place-items:center">{ic(icn[k],22,"#1F5B45")}</span><div><div class="lbl">{s}</div><h2 class="d" style="margin:2px 0 4px;font-size:18px;line-height:24px">{t}</h2><p class="meta" style="margin:0;font-size:14px;line-height:20px">{d}</p></div></a>' for k,t,d,s in PAGES)
    sk='<div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))" aria-busy="true">'+'<div class="card" style="padding:18px;display:flex;gap:14px"><span class="sk" style="width:44px;height:44px"></span><div style="flex:1"><div class="sk" style="height:11px;width:30%;margin-bottom:8px"></div><div class="sk" style="height:16px;width:80%;margin-bottom:8px"></div><div class="sk" style="height:12px"></div></div></div>'*4+'</div>'
    hero=f'<section style="background:#1F5B45;color:#fff;border-radius:16px;padding:28px 24px;margin-bottom:20px"><span class="stamp" style="font-size:14px">Written by seniors</span><h1 class="d" style="margin:12px 0 6px;font-size:32px;line-height:36px;font-weight:800">First things first</h1><p style="margin:0;color:#DCEBE3;font-size:16px;line-height:25px;max-width:36em">Everything nobody tells you before day one. Free to read, no account needed.</p></section>'
    return f'''<div style="max-width:960px">{hero}<div class="vh-b"><div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))">{cards}</div><p class="meta" style="margin:16px 0 0">Spotted something out of date? Post it on the general wall and the team will fix the page.</p></div><div class="v v-b">{sk}</div></div>'''
write4('Guide.dc.html','First things first','more','More / First things first',guide,[('a','Guide pages'),('b','Loading')],900)

def gpage(ph):
    steps=[("Enter at Silver Jubilee Gate","Most points drop you just inside the gate. Keep the gate behind you."),
           ("Walk straight along the main road","Follow the main road for about 8 minutes. You'll pass the administration block on your right."),
           ("Turn left at the second roundabout","Look for the signboards pointing to the Department of Computer Science."),
           ("UBIT is the building with the big front steps","Classes for first years are usually on the ground and first floor. Ask at reception if your room isn't listed.")]
    st=''.join(f'<div class="step"><b class="n">{i+1}</b><div><b style="font-size:16px">{t}</b><p style="margin:2px 0 0;color:#1E2A24">{d}</p></div></div>' for i,(t,d) in enumerate(steps))
    art=f'''<a href="{P(ph,"Guide.dc.html")}" class="row" style="gap:6px;color:#1F5B45;font-weight:600;text-decoration:none;margin-bottom:14px;min-height:36px">{ic("back",18,"#1F5B45",2.2)}First things first</a>
<article class="prose card" style="padding:28px;border-radius:16px"><div class="lbl">Getting around</div><h1 class="d" style="margin:4px 0 8px;font-size:30px;line-height:36px;font-weight:800">Silver Jubilee Gate to UBIT on foot</h1>
<div class="row" style="gap:16px;margin-bottom:8px"><span class="d" style="font-weight:800;font-size:22px;color:#1F5B45">18 min</span><span class="meta">About 1.4 km · flat · shade for half of it</span></div>
<p style="margin:0 0 8px">If your point drops you at Silver Jubilee Gate, give yourself 20 minutes to reach UBIT, longer in the first week when you'll stop to check the signs.</p>
<h2>The route</h2>{st}
<h2>Good to know</h2><ul style="margin:0;padding-left:20px"><li>Points start leaving from 1:30 PM. Leave UBIT by 1:10 PM to make the walk back.</li><li>Carry water from April to October. The middle stretch has little shade.</li><li>Coming from Maskan Gate is shorter: about 12 minutes.</li></ul>
<div class="row" style="margin-top:24px;padding-top:16px;border-top:1px solid #E2DACB;justify-content:space-between"><span class="meta">Written by the KU Connect team · checked Dec 2026</span><a href="{P(ph,"Trip.dc.html")}" class="btn sec sm">{ic("trip",16)}Plan the whole trip</a></div></article>
<p class="meta" style="margin:12px 0 0">Sample content for the prototype. The team will write the real route after walking it.</p>'''
    nf=f'<div class="card state" style="padding:56px 20px">{ic("book",36,"#56615B")}<h1 class="d" style="margin:6px 0;font-size:24px">This guide page isn\'t here anymore</h1><p class="meta" style="margin:0 0 16px;font-size:15px">It may have been renamed or merged into another page.</p><a href="{P(ph,"Guide.dc.html")}" class="btn sec">See all guide pages</a></div>'
    return f'<div style="max-width:760px"><div class="vh-b">{art}</div><div class="v v-b">{nf}</div></div>'
write4('GuidePage.dc.html','Guide page','more','More / First things first',gpage,[('a','Article'),('b','Page not found')],1250)
