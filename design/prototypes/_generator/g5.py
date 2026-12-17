import sys,re; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from shell import *
LINKS={'home':'Home.dc.html','batch':'Batch.dc.html','walls':'Walls.dc.html','msgs':'Messages.dc.html','trip':'Trip.dc.html','guide':'Guide.dc.html','more':'More.dc.html','profile':'Profile.dc.html','soon':'Soon.dc.html',
 'a_users':'AdminUsers.dc.html','a_reports':'AdminReports.dc.html','a_guide':'AdminGuide.dc.html'}
def P(ph,f): return L(f,ph)
def W(name,title,active,crumb,fn,states,dh,admin=False):
    for ph in (False,True):
        h=shell(title,active,crumb,fn(ph),states,ph,LINKS,(390,844) if ph else (1280,dh),admin=admin)
        if admin:
            h=re.sub(r'<div class="row" style="gap:10px"><a class="ib".*?</div>\n</header>','<div class="row" style="gap:10px"><span class="stamp" style="font-size:13px">Admin</span><a href="'+P(ph,'Login.dc.html')+'" class="btn sec sm">Log out</a></div>\n</header>',h,flags=re.S)
        open(OUT_DIR+'/'+L(name,ph),'w').write(h)
def dialog(title,body,ok,danger=True,extra=''):
    return f'''<div style="position:fixed;inset:0;background:rgba(30,42,36,.45);z-index:9;display:grid;place-items:center;padding:16px"><div role="dialog" aria-modal="true" class="card" style="max-width:420px;width:100%;padding:24px;border-radius:16px"><h2 class="d" style="margin:0 0 8px;font-size:21px">{title}</h2>{body}{extra}<div class="row" style="justify-content:flex-end;margin-top:20px"><button class="btn sec">Cancel</button><button class="btn" style="background:{'#A8372A' if danger else '#1F5B45'};color:#fff">{ok}</button></div></div></div>'''
def toast(t): return f'<div role="status" style="position:fixed;left:50%;transform:translateX(-50%);bottom:88px;z-index:6;display:flex;gap:10px;align-items:center;padding:12px 16px;border-radius:10px;background:#1E2A24;color:#F7F3EA;font-weight:500;white-space:nowrap">{ic("check",18,"#F5C842",2.4)}{t}</div>'
def sec(title,inner,note=''): return f'<section class="card" style="padding:20px;margin-bottom:16px"><h2 class="d" style="margin:0 0 4px;font-size:19px">{title}</h2>{f"<p class=meta style=margin:0 0 12px>{note}</p>" if note else ""}{inner}</section>'
def rowi(l,v,a=''): return f'<div class="row" style="justify-content:space-between;padding:12px 0;border-top:1px solid #E2DACB;flex-wrap:nowrap"><div><div class="meta">{l}</div><div style="font-weight:600">{v}</div></div>{a}</div>'

# ---------- PROFILE ----------
def profile(ph):
    head=f'''<section class="card" style="padding:24px;margin-bottom:16px;border-radius:16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap"><span class="av" style="width:64px;height:64px;font-size:22px">HK</span><div style="flex:1"><h1 class="d" style="margin:0;font-size:26px;line-height:32px;font-weight:800">Hira Khan</h1><div class="meta" style="font-size:14px">Computer Science · BSCS 2027 · joined 3 Dec 2026</div></div><div style="text-align:center;padding:10px 16px;border-radius:10px;background:#DCEBE3"><div class="d" style="font-size:26px;font-weight:800;color:#1F5B45;line-height:30px">6</div><div class="meta" style="color:#1F5B45;font-weight:600">points</div></div></section>'''
    acct=sec("Account",rowi("Name","Hira Khan",'<button class="btn sec sm">Edit</button>')+rowi("Email (only you see this)","hira.khan@gmail.com")+rowi("Password","Last changed 3 Dec 2026",'<a href="#" class="btn sec sm">Change</a>'))
    prog_ok=sec("Your program",rowi("Department","Computer Science (UBIT)")+rowi("Program and intake","BS Computer Science · 2027",'<button class="btn sec sm">Change once</button>'),"You can change your department, program or intake one time. Your old posts stay on their walls.")
    prog_lock=sec("Your program",rowi("Department","Computer Science (UBIT)")+rowi("Program and intake","BS Computer Science · 2027",'<span class="meta" style="font-weight:600">Already changed</span>'),"You've used your one change. Contact the admin if something is wrong.")
    trip=sec("Saved home",rowi("Home area (private)","Gulshan-e-Iqbal, Block 13",'<div class="row" style="gap:6px"><a href="'+P(ph,"Trip.dc.html")+'" class="btn sec sm">Edit</a><button class="btn ghost sm" style="color:#A8372A">Remove</button></div>'),"Only you can see this. It's never shown to other students.")
    blk=sec("Blocked people",rowi("Faraz Ahmed","Applied Physics · BS 2026",'<button class="btn sec sm">Unblock</button>'),"They can't message you or see you in lists. Their wall posts stay visible.")
    out=f'''<section class="card" style="padding:20px"><div class="row" style="justify-content:space-between"><a href="{P(ph,"Main.dc.html") if False else ("Landing-phone.dc.html" if ph else "Main.dc.html")}" class="btn sec">Log out</a><button class="btn ghost" style="color:#A8372A">Delete account</button></div></section>'''
    dele=dialog("Delete your account?",'<p style="margin:0 0 6px">You\'ll be logged out and can\'t log back in. Your messages and saved trip are deleted.</p><p class="meta" style="margin:0">Your posts and replies stay on the walls, shown as "Removed user".</p>',"Delete account",extra='<label style="display:block;margin-top:14px"><span style="font-weight:600;display:block;margin-bottom:6px">Type DELETE to confirm</span><input class="inp" value="DELETE"></label>')
    chg=dialog("Change your program?",'<p style="margin:0 0 6px">You\'re moving to <b>Software Engineering · BSSE 2027</b>. You can only do this once.</p><p class="meta" style="margin:0">You\'ll join the new batch and department walls. Your old posts stay where they are.</p>',"Change program",danger=False)
    edit=f'<section class="card" style="padding:20px;margin-bottom:16px;border:2px solid #1F5B45"><label for="nm" style="font-weight:600;display:block;margin-bottom:6px">Name</label><input id="nm" class="inp" value="Hira Khan"><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn sec sm">Cancel</button><button class="btn pri sm">Save name</button></div></section>'
    return f'''<div style="max-width:720px">{head}
<div class="vh-b">{acct}</div><div class="v v-b">{edit}</div>
<div class="vh-e">{prog_ok}</div><div class="v v-e">{prog_lock}</div>
{trip}{blk}{out}
<div class="v v-b">{toast("Name saved")}</div><div class="v v-c">{chg}</div><div class="v v-d">{dele}</div></div>'''
W('Profile.dc.html','Profile','more','More / Profile',profile,[('a','Default'),('b','Editing name'),('c','Change program'),('d','Delete account'),('e','Program locked')],1250)

# ---------- MORE ----------
SOON=[("Events","Society meetups, seminars and sports days in one calendar."),("Marketplace","Buy and sell used books, lab coats and calculators."),("Lost and found","Post what you lost, or what you found on campus."),("Student deals","Discounts for KU students at nearby shops."),("GPA calculator","Work out your semester GPA and CGPA."),("Mentorship","Get matched with a senior from your department.")]
def more(ph):
    lk=lambda f,t,d,i: f'<a href="{P(ph,f)}" class="card" style="display:flex;gap:14px;align-items:center;padding:16px 18px;text-decoration:none;color:#1E2A24"><span style="width:44px;height:44px;flex:none;border-radius:10px;background:#DCEBE3;display:grid;place-items:center">{ic(i,22,"#1F5B45")}</span><div style="flex:1"><b style="font-size:16px">{t}</b><div class="meta">{d}</div></div>{ic("back",18,"#56615B",2,"style=\'transform:rotate(180deg)\'")}</a>'
    soon=''.join(f'<a href="{P(ph,"Soon.dc.html")}" class="card" style="padding:16px;text-decoration:none;color:#1E2A24;background:#F7F3EA;border-style:dashed;box-shadow:none"><div class="row" style="justify-content:space-between"><b>{t}</b><span class="soon" style="margin:0">Soon</span></div><div class="meta" style="margin-top:4px">{d}</div></a>' for t,d in SOON)
    return f'''<div style="max-width:880px"><h1 class="d" style="margin:0 0 16px;font-size:28px;line-height:34px;font-weight:800">More</h1>
<div style="display:grid;gap:10px;margin-bottom:28px">{lk("Guide.dc.html","First things first","Guides written by seniors","book")}{lk("Profile.dc.html","Profile and settings","Name, program, saved home, blocked people","user")}{lk("Discover.dc.html","Discover students","Find people across KU","search")}</div>
<h2 class="d" style="margin:0 0 4px;font-size:21px">Coming soon</h2><p class="meta" style="margin:0 0 12px;font-size:14px">We're building these after the first release.</p>
<div style="display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))">{soon}</div>
<p class="meta" style="margin:24px 0 0">KU Connect is a student project, not an official University of Karachi service.</p></div>'''
W('More.dc.html','More','more','More',more,[('a','Default')],1000)

def soonp(ph):
    return f'''<div style="max-width:620px;margin:0 auto;padding-top:24px;text-align:center"><span class="stamp" style="font-size:15px">Coming soon</span>
<div style="width:96px;height:96px;margin:24px auto 16px;border-radius:24px;background:#DCEBE3;display:grid;place-items:center;transform:rotate(-4deg)">{ic("trip",48,"#1F5B45",1.6)}</div>
<h1 class="d" style="margin:0 0 8px;font-size:32px;line-height:38px;font-weight:800">Marketplace</h1>
<p style="margin:0 auto 24px;font-size:17px;line-height:26px;color:#56615B;max-width:28em">Buy and sell used books, lab coats and calculators with other KU students. We're building this after the first release.</p>
<div class="row" style="justify-content:center"><a href="{P(ph,"More.dc.html")}" class="btn sec">Back to More</a><a href="{P(ph,"Walls.dc.html")}" class="btn pri">Suggest a feature on the wall</a></div></div>'''
W('Soon.dc.html','Coming soon','more','More / Marketplace',soonp,[('a','Marketplace')],820)

# ---------- ERRORS ----------
def errp(ph):
    blk=lambda big,t,d,btns,icn: f'<div style="max-width:560px;margin:0 auto;padding-top:32px;text-align:center"><div class="d" style="font-size:88px;line-height:88px;font-weight:800;color:#E2DACB;letter-spacing:-.03em">{big}</div><div style="margin:-28px auto 16px;width:64px;height:64px;border-radius:999px;background:#FFFDF8;border:1px solid #E2DACB;display:grid;place-items:center;position:relative">{icn}</div><h1 class="d" style="margin:0 0 8px;font-size:28px;line-height:34px;font-weight:800">{t}</h1><p style="margin:0 auto 24px;color:#56615B;font-size:16px;max-width:28em">{d}</p><div class="row" style="justify-content:center">{btns}</div></div>'
    home=f'<a href="{P(ph,"Home.dc.html")}" class="btn pri">Go to Home</a>'
    return f'''<div class="vh-b vh-c">{blk("404","This page took a wrong turn","Maybe it moved, or the link was mistyped. Like missing the point at NIPA, it happens to everyone once.",home+f'<a href="{P(ph,"Walls.dc.html")}" class="btn sec">Ask on the wall</a>',ic("pin",28,"#1F5B45"))}</div>
<div class="v v-b">{blk("500","Something went wrong on our side","We couldn't load this page. Nothing you did caused it. Try again in a minute.",'<button class="btn pri">Try again</button>'+home,ic("alert",28,"#A8372A"))}</div>
<div class="v v-c">{blk("","You're offline","Check your mobile data or Wi-Fi. Anything you were typing is still here.",'<button class="btn pri">Try again</button>',ic("wifi",28,"#9A4A12"))}</div>'''
W('Error.dc.html','Error','','',errp,[('a','Not found (404)'),('b','Server error'),('c','Offline')],760)

# ---------- ADMIN ----------
USERS=[("Hira Khan","HK","hira.khan@gmail.com","Computer Science · BSCS 2027","3 Dec 2026",""),("Faraz Ahmed","FA","faraz.a92@gmail.com","Applied Physics · BS 2026","1 Dec 2026","3 reports"),("Sana Qureshi","SQ","sanaq.ku@gmail.com","Mass Comm · BS 2027","5 Dec 2026",""),("Usman Raza","UR","usman.raza@outlook.com","Business Admin · BBA 2025","28 Nov 2026",""),("Zoya Kazmi","ZK","zoyakazmi@gmail.com","Pharmacy · PharmD 2027","9 Dec 2026","Banned")]
def ausers(ph):
    def st(s):
        if s=='Banned': return '<span class="tag" style="background:#F6DDD7;color:#A8372A">Banned</span>'
        if s: return f'<span class="tag" style="background:#FCEFC0;color:#1E2A24">{s}</span>'
        return '<span class="tag" style="background:#DCEBE3;color:#1F5B45">Active</span>'
    rows=''.join(f'<tr style="border-top:1px solid #E2DACB{";background:#DCEBE3" if i==1 and not ph else ""}"><td style="padding:10px 12px"><div class="row" style="flex-wrap:nowrap"><span class="av s">{a}</span><b>{n}</b></div></td><td class="dk" style="padding:10px 12px">{e}</td><td style="padding:10px 12px">{d}</td><td class="dk" style="padding:10px 12px">{j}</td><td style="padding:10px 12px">{st(s)}</td></tr>' for i,(n,a,e,d,j,s) in enumerate(USERS))
    table=f'<div class="card" style="overflow-x:auto;padding:0"><table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr class="lbl" style="text-align:left;background:#EFE9DC"><th style="padding:10px 12px">Name</th><th class="dk" style="padding:10px 12px">Email</th><th style="padding:10px 12px">Department · batch</th><th class="dk" style="padding:10px 12px">Joined</th><th style="padding:10px 12px">Status</th></tr></thead><tbody>{rows}</tbody></table></div>'
    voucher='<div style="aspect-ratio:4/3;border-radius:10px;background:#FFFDF8;border:1px solid #E2DACB;padding:14px;font-size:11px;line-height:15px;color:#56615B;position:relative;overflow:hidden;transform:rotate(-1deg)"><b style="color:#1E2A24;font-size:12px">ADMISSION FEE VOUCHER</b><div style="margin:6px 0;height:1px;background:#E2DACB"></div>Name: Faraz Ahmed<br>Program: BS Applied Physics<br>Challan no: 2026-•••••<br>Amount: Rs ••,•••<div style="position:absolute;right:12px;bottom:12px;padding:4px 8px;border:2px solid #1F5B45;color:#1F5B45;font-weight:700;transform:rotate(-8deg)">PAID</div><div style="position:absolute;left:14px;bottom:10px" class="meta">Sample image</div></div>'
    detail=f'''<section class="card" style="padding:20px"><div class="row" style="margin-bottom:12px"><span class="av" style="width:48px;height:48px;font-size:16px">FA</span><div style="flex:1"><b style="font-size:17px">Faraz Ahmed</b><div class="meta">faraz.a92@gmail.com</div></div></div>
{rowi("Department · batch","Applied Physics · BS 2026")}{rowi("Joined","1 Dec 2026")}{rowi("Reports against","3 (2 replies, 1 post)",'<a href="'+P(ph,"AdminReports.dc.html")+'" class="btn sec sm">View</a>')}
<div class="lbl" style="margin:14px 0 8px">Fee voucher</div>{voucher}
<div class="row" style="margin-top:16px"><button class="btn" style="background:#A8372A;color:#fff;flex:1">Ban user</button></div><p class="meta" style="margin:8px 0 0">Banned users can't log in. Their content stays, shown as "Removed user".</p></section>'''
    banned=detail.replace('<button class="btn" style="background:#A8372A;color:#fff;flex:1">Ban user</button>','<div class="row" style="flex:1;justify-content:space-between;padding:10px 12px;border-radius:10px;background:#F6DDD7"><b style="color:#A8372A">Banned 17 Dec 2026</b><button class="btn sec sm">Unban</button></div>')
    search=f'<div class="row" style="margin-bottom:12px"><label style="position:relative;flex:1 1 260px"><span style="position:absolute;left:12px;top:12px">{ic("search",18,"#56615B")}</span><input class="inp" style="padding-left:38px" placeholder="Search by name or email" aria-label="Search users"></label><span class="inp" style="flex:0 1 200px;display:flex;align-items:center;justify-content:space-between">All statuses<span>▾</span></span></div>'
    grid=lambda d: f'<div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));align-items:start"><div>{search}{table}<p class="meta">1,284 students · showing 5</p></div><div>{d}</div></div>'
    ban=dialog("Ban Faraz Ahmed?",'<p style="margin:0 0 6px">He won\'t be able to log in. His posts, replies and messages stay, shown as "Removed user".</p><p class="meta" style="margin:0">You can unban him later from this page.</p>',"Ban user")
    head='<h1 class="d" style="margin:0 0 16px;font-size:28px;line-height:34px;font-weight:800">Users</h1>'
    if ph:
        return head+f'<div class="vh-b vh-c vh-d">{search}{table}</div><div class="v v-b">{detail}</div><div class="v v-c">{detail}{ban}</div><div class="v v-d">{banned}{toast("Faraz Ahmed is banned")}</div>'
    return head+f'<div class="vh-c vh-d">{grid(detail)}</div><div class="v v-c">{grid(detail)}{ban}</div><div class="v v-d">{grid(banned)}{toast("Faraz Ahmed is banned")}</div>'
W('AdminUsers.dc.html','Admin users','a_users','Admin / Users',ausers,[('a','User list'),('b','User detail'),('c','Ban confirm'),('d','Banned')],1000,admin=True)

def areports(ph):
    def rep(kind,wall,author,body,n,why,ago):
        return f'''<article class="card" style="padding:18px"><div class="row" style="justify-content:space-between"><div class="row" style="gap:6px"><span class="tag">{kind}</span><span class="meta">{wall} · {ago}</span></div><span class="tag" style="background:#F6DDD7;color:#A8372A">{n} reports</span></div>
<div class="who" style="margin:10px 0 6px"><span class="av s">{author[:1]}{author.split()[1][:1]}</span><b>{author}</b></div><p style="margin:0 0 10px;padding:10px 12px;border-left:3px solid #A8372A;background:#F7F3EA;border-radius:0 10px 10px 0">{body}</p>
<div class="meta" style="margin-bottom:12px">Reasons given: {why}</div><div class="row"><button class="btn sm" style="background:#A8372A;color:#fff">Remove content</button><button class="btn sec sm">Dismiss</button><a href="{P(ph,"AdminUsers.dc.html")}" class="btn ghost sm" style="margin-left:auto">View author</a></div></article>'''
    q=rep("Reply","General wall","Faraz Ahmed","Only idiots take the point bus. Get a car or stay home.",3,"Abusive (2), Spam (1)","2h")+rep("Post","Pharmacy wall","Kamran Shah","Selling past papers for every subject, WhatsApp 0300-555-0142",2,"Spam (2)","5h")+rep("Reply","BSCS 2027 batch wall","Faraz Ahmed","Nobody cares where you're from lol",1,"Unkind (1)","1 day")
    empty=f'<div class="card state" style="padding:56px 20px">{ic("check",36,"#1F5B45",2.4)}<h2 class="d" style="margin:6px 0;font-size:21px">No reports waiting</h2><p class="meta" style="margin:0;font-size:15px">New reports from students show up here.</p></div>'
    return f'''<div style="max-width:820px"><div class="row" style="justify-content:space-between;margin-bottom:16px"><h1 class="d" style="margin:0;font-size:28px;line-height:34px;font-weight:800">Reports</h1><div class="seg"><span class="on">Open · 3</span><span>Resolved</span></div></div>
<div class="vh-c"><div style="display:grid;gap:12px">{q}</div><p class="meta" style="margin-top:12px">Phone numbers in sample content use 555.</p></div><div class="v v-c">{empty}</div><div class="v v-b">{toast("Reply removed. The author sees it as removed.")}</div></div>'''
W('AdminReports.dc.html','Admin reports','a_reports','Admin / Reports',areports,[('a','Queue'),('b','Removed'),('c','Empty queue')],1000,admin=True)

def aguide(ph):
    pages=["Silver Jubilee Gate to UBIT on foot","Maskan Gate to Pharmacy and Science departments","Canteens worth the walk","Your first week checklist","How KU points work","Library card and study spots"]
    lst=''.join(f'<div class="row" style="justify-content:space-between;padding:12px 16px;border-top:1px solid #E2DACB;flex-wrap:nowrap{";background:#DCEBE3" if i==0 and not ph else ""}"><div><b>{t}</b><div class="meta">Edited {["2 days","3 days","5 days","1 week","1 week","2 weeks"][i]} ago</div></div><div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sec sm">Edit</button><button class="btn ghost sm" aria-label="Delete page">{ic("x",16,"#A8372A",2.2)}</button></div></div>' for i,t in enumerate(pages))
    listc=f'<section class="card" style="padding:0;overflow:hidden"><div class="row" style="justify-content:space-between;padding:12px 16px"><b>6 pages</b><button class="btn pri sm">{ic("plus",16,"#fff",2.2)}New page</button></div>{lst}</section>'
    ed=f'''<section class="card" style="padding:20px;display:grid;gap:14px"><div><label style="font-weight:600;display:block;margin-bottom:6px">Title</label><input class="inp" value="Silver Jubilee Gate to UBIT on foot"></div>
<div class="row" style="gap:12px"><label style="flex:1 1 160px"><span style="font-weight:600;display:block;margin-bottom:6px">Section</span><span class="inp" style="display:flex;align-items:center;justify-content:space-between">Getting around<span>▾</span></span></label><label style="flex:1 1 160px"><span style="font-weight:600;display:block;margin-bottom:6px">Last checked</span><input class="inp" value="12 Dec 2026"></label></div>
<div><label style="font-weight:600;display:block;margin-bottom:6px">Content <span class="meta">(Markdown)</span></label><div class="row" style="gap:4px;padding:6px;border:1px solid #948A78;border-bottom:0;border-radius:10px 10px 0 0;background:#EFE9DC"><span class="btn ghost sm" style="color:#1E2A24"><b>B</b></span><span class="btn ghost sm" style="color:#1E2A24">H2</span><span class="btn ghost sm" style="color:#1E2A24">List</span><span class="btn ghost sm" style="color:#1E2A24">Link</span></div><textarea class="inp" style="min-height:220px;padding:12px 14px;border-radius:0 0 10px 10px;font-family:ui-monospace,monospace;font-size:14px;line-height:22px">If your point drops you at Silver Jubilee Gate, give yourself 20 minutes...

## The route
1. **Enter at Silver Jubilee Gate.** Keep the gate behind you.
2. **Walk straight along the main road** for about 8 minutes.</textarea></div>
<div class="row" style="justify-content:flex-end"><button class="btn sec">Preview</button><button class="btn pri">Save page</button></div></section>'''
    dele=dialog("Delete this guide page?",'<p style="margin:0">"Library card and study spots" will be removed for everyone. This can\'t be undone.</p>',"Delete page")
    head='<h1 class="d" style="margin:0 0 16px;font-size:28px;line-height:34px;font-weight:800">Guide pages</h1>'
    if ph: return head+f'<div class="vh-b">{listc}</div><div class="v v-b">{ed}</div><div class="v v-c">{dele}</div>'
    return head+f'<div style="display:grid;gap:16px;grid-template-columns:minmax(0,380px) minmax(0,1fr);align-items:start">{listc}{ed}</div><div class="v v-b">{toast("Page saved. Students see it now.")}</div><div class="v v-c">{dele}</div>'
W('AdminGuide.dc.html','Admin guide pages','a_guide','Admin / First things first',aguide,[('a','Pages'),('b','Edit and save'),('c','Delete confirm')],1000,admin=True)
