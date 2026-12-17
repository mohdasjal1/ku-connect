import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from shell import *
LINKS={'home':'Home.dc.html','batch':'Batch.dc.html','walls':'Walls.dc.html','msgs':'Messages.dc.html','trip':'Trip.dc.html','guide':'Guide.dc.html','more':'More.dc.html','profile':'Profile.dc.html','soon':'Soon.dc.html'}
def P(phone,f): return L(f,phone)

def post(phone,title,body,name,ini,where,ago,up,replies,tags=(),q=False,ans=False,pts=None,on=False,href='Post.dc.html'):
    t=''.join(f'<span class="tag">{x}</span>' for x in tags)
    badges=('<span class="q">Question</span>' if q else '')+(f'<span class="ok">{ic("check",12,"#1F5B45",3)}Answered</span>' if ans else '')
    p=f'<span class="pts">{pts} pts</span>' if pts is not None else ''
    return f'''<article class="card post"><div class="vote{' on' if on else ''}"><button aria-label="Upvote" aria-pressed="{'true' if on else 'false'}">{ic("up",18,"#1E2A24",2.2)}</button><b>{up}</b></div>
<div><div class="row" style="gap:6px;margin-bottom:2px">{badges}</div><a href="{P(phone,href)}" style="color:#1E2A24;text-decoration:none"><h3 class="ptitle">{title}</h3></a>
<p style="margin:0 0 10px;color:#1E2A24;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">{body}</p>
<div class="row" style="justify-content:space-between"><div class="who"><span class="av s">{ini}</span><b>{name}</b>{p}<span>{where} · {ago}</span></div><div class="row" style="gap:6px">{t}<span class="meta" style="display:inline-flex;gap:4px;align-items:center">{ic("walls",16,"#56615B")}{replies}</span></div></div></div></article>'''

def skel(n=3):
    one='<div class="card" style="padding:16px;display:grid;grid-template-columns:44px 1fr;gap:12px"><div class="sk" style="height:56px"></div><div><div class="sk" style="height:18px;width:60%;margin-bottom:10px"></div><div class="sk" style="height:12px;margin-bottom:6px"></div><div class="sk" style="height:12px;width:80%;margin-bottom:12px"></div><div class="sk" style="height:12px;width:40%"></div></div></div>'
    return '<div style="display:grid;gap:12px" aria-busy="true" aria-label="Loading posts">'+one*n+'</div>'
def errblock(msg='We couldn\'t load the wall.'):
    return f'<div class="card state">{ic("wifi",32,"#A8372A")}<h3 class="d" style="margin:4px 0;font-size:19px">{msg}</h3><p class="meta" style="margin:0 0 16px;font-size:15px">Check your connection and try again. Your draft posts are safe.</p><button class="btn sec">Try again</button></div>'

BATCH_POSTS=lambda ph: ''.join([
 post(ph,"Who's coming from Gulshan on the 7th?","Orientation starts at 9. Thinking of taking the W-11 from Gulshan Chowrangi together around 7:30. Anyone in?","Ayesha Siddiqui","AS","BSCS 2027","2h",9,14,("orientation","commute"),pts=18,on=True),
 post(ph,"Is 8 GB RAM enough for first semester?","My cousin says I need a new laptop for programming fundamentals. Is my old one with 8 GB okay or should I upgrade before classes start?","Muhammad Ali Shah","MA","BSCS 2027","5h",6,8,("laptop",),q=True,pts=12),
 post(ph,"Section A or B, does it matter?","Got Section B on the list. Do sections have different teachers or timings?","Zainab Farooq","ZF","BSCS 2027","Yesterday",4,5,("sections",),q=True,ans=True,pts=8),
 post(ph,"Anyone else coming from Hyderabad?","Will be travelling up on weekends. Would love to know if anyone else is doing the same.","Fatima Memon","FM","BSCS 2027","2 days",3,6,(),pts=6),
])

# ---------- HOME ----------
def home(ph):
    mini=lambda t,n,m: f'<a href="{P(ph,"Post.dc.html")}" style="display:block;padding:12px 0;border-top:1px solid #E2DACB;text-decoration:none;color:#1E2A24"><div style="font-weight:600">{t}</div><div class="meta">{n} · {m}</div></a>'
    batch=f'''<section class="card" style="padding:20px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div><div class="lbl">My batch</div><h2 class="d" style="margin:2px 0 0;font-size:21px;line-height:28px">UBIT · BSCS <span class="stamp" style="font-size:14px">2027</span></h2></div><a href="{P(ph,"Batch.dc.html")}" class="btn sec sm">Open wall</a></div>
{mini("Who's coming from Gulshan on the 7th?","Ayesha Siddiqui","14 replies · 2h")}{mini("Is 8 GB RAM enough for first semester?","Muhammad Ali Shah","8 replies · 5h")}{mini("Section A or B, does it matter?","Zainab Farooq","Answered · yesterday")}</section>'''
    batch_empty=f'''<section class="card" style="padding:20px"><div class="lbl">My batch</div><h2 class="d" style="margin:2px 0 8px;font-size:21px;line-height:28px">UBIT · BSCS <span class="stamp" style="font-size:14px">2027</span></h2><div style="padding:20px;border:2px dashed #E2DACB;border-radius:10px;text-align:center"><div style="font-weight:600">Nobody has posted yet.</div><p class="meta" style="margin:4px 0 12px">You're one of the first 12. Say hi and tell people where you're from.</p><a href="{P(ph,"NewPost.dc.html")}" class="btn pri sm">Write the first post</a></div></section>'''
    req=f'''<a href="{P(ph,"Messages.dc.html")}" class="card" style="display:flex;gap:14px;align-items:center;padding:16px 20px;text-decoration:none;color:#1E2A24;background:#FCEFC0;border-color:#F5C842"><span class="ib" style="flex:none">{ic("msg")}<span class="cnt">2</span></span><div style="flex:1"><div style="font-weight:600">2 message requests</div><div class="meta">Sana Qureshi (Mass Comm) and Usman Raza (BBA) want to chat.</div></div><span style="font-weight:600;color:#1F5B45">Review</span></a>'''
    trip=f'''<section class="card" style="padding:20px"><div class="row" style="justify-content:space-between"><div class="lbl">My trip to KU</div><a href="{P(ph,"Trip.dc.html")}" class="meta" style="color:#1F5B45;font-weight:600">Change</a></div><div style="font-weight:600;font-size:17px;margin:6px 0 2px">Gulshan Block 13 to UBIT</div><div class="meta" style="margin-bottom:12px">About 64 min · about Rs 100 · 4 legs</div>
<div class="row" style="gap:4px;flex-wrap:nowrap">{''.join(f'<span class="d" style="flex:{f};text-align:center;padding:5px 2px;border-radius:6px;background:{c};color:{tc};font-weight:800;font-size:12px;line-height:15px;{x}">{t}</span>' for f,c,tc,t,x in [(10,"#2D4F8A","#fff","Blk 13",""),(14,"#9A4A12","#fff","W-11",""),(22,"#1F5B45","#fff","Point 9",""),(18,"#FFFDF8","#1E2A24","Walk","box-shadow:inset 0 0 0 1.5px #56615B")])}</div></section>'''
    trip_empty=f'''<section class="card" style="padding:20px"><div class="lbl">My trip to KU</div><div style="font-weight:600;font-size:17px;margin:6px 0 2px">Where are you coming from?</div><p class="meta" style="margin:0 0 12px">Add your area once. We'll plan chingchi, bus, point and the walk from the gate.</p><a href="{P(ph,"Trip.dc.html")}" class="btn pri sm">{ic("pin",16,"#fff")}Plan my trip</a></section>'''
    dept=f'''<section class="card" style="padding:20px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div><div class="lbl">Department wall</div><h2 class="d" style="margin:2px 0 0;font-size:21px;line-height:28px">Computer Science</h2></div><a href="{P(ph,"Walls.dc.html")}" class="btn sec sm">Open</a></div>
{mini("Which office handles ID cards?","Hira Khan","Answered · 3 replies")}{mini("PF lab: bring your own laptop or use the lab?","Hamza Tariq","5 replies · 1 day")}</section>'''
    guide=f'''<a href="#" style="display:flex;gap:14px;align-items:center;padding:18px 20px;border-radius:10px;background:#1F5B45;color:#fff;text-decoration:none">{ic("book",26,"#F5C842")}<div style="flex:1"><div class="d" style="font-weight:800;font-size:18px">First things first</div><div style="color:#DCEBE3;font-size:14px">Gate to department, canteens, day-one basics.</div></div>{ic("back",20,"#fff",2,'style="transform:rotate(180deg)"')}</a>'''
    sk='<div class="card" style="padding:20px"><div class="sk" style="height:12px;width:30%;margin-bottom:10px"></div><div class="sk" style="height:22px;width:55%;margin-bottom:16px"></div><div class="sk" style="height:14px;margin-bottom:8px"></div><div class="sk" style="height:14px;width:70%"></div></div>'
    grid='display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));align-items:start'
    return f'''<h1 class="d" style="margin:0 0 4px;font-size:28px;line-height:34px;font-weight:800">Good evening, Hira</h1><p class="meta" style="margin:0 0 20px;font-size:15px">Classes start in 21 days. 42 batchmates are already here.</p>
<div class="v v-a" style="display:none"></div>
<div class="vh-b vh-c" style="display:grid;gap:16px">{req}<div style="{grid}"><div style="display:grid;gap:16px">{batch}{guide}</div><div style="display:grid;gap:16px">{trip}{dept}</div></div></div>
<div class="v v-b"><div style="{grid}"><div style="display:grid;gap:16px">{batch_empty}{guide}</div><div style="display:grid;gap:16px">{trip_empty}<section class="card" style="padding:20px"><div class="lbl">Message requests</div><p class="meta" style="margin:6px 0 10px">No requests yet. Find people from your area or department.</p><a href="{P(ph,"Discover.dc.html")}" class="btn sec sm">{ic("search",16)}Discover students</a></section></div></div></div>
<div class="v v-c" aria-busy="true"><div style="{grid}">{sk*4}</div></div>'''
write('Home.dc.html','Home','home','Home',home,[('a','Default'),('b','New account (empty)'),('c','Loading')],LINKS,1000,844)

# ---------- BATCH header ----------
def bhead(ph,tab):
    return f'''<div class="card" style="padding:20px 20px 0;margin-bottom:16px;border-radius:16px"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="lbl">My batch</div><h1 class="d" style="margin:2px 0 2px;font-size:28px;line-height:34px;font-weight:800">UBIT · BSCS <span class="stamp" style="font-size:16px;vertical-align:4px">2027</span></h1><div class="meta" style="font-size:14px">Computer Science · BS Computer Science · 43 members</div></div>
<a href="{P(ph,"NewPost.dc.html")}" class="btn pri dk">{ic("plus",18,"#fff",2.2)}New post</a></div>
<div class="tabs" style="margin-top:16px;border:0"><a href="{P(ph,"Batch.dc.html")}" class="{'on' if tab=='w' else ''}">Wall</a><a href="{P(ph,"Batchmates.dc.html")}" class="{'on' if tab=='m' else ''}">Batchmates · 43</a></div></div>'''
fab=lambda ph: f'<a href="{P(ph,"NewPost.dc.html")}" class="btn pri ph" style="position:fixed;right:16px;bottom:80px;z-index:4;border-radius:999px;min-height:52px;box-shadow:0 4px 12px rgba(30,42,36,.25)">{ic("plus",18,"#fff",2.2)}New post</a>'
def sortbar(ph,search=True,val=''):
    return f'''<div class="row" style="justify-content:space-between;margin-bottom:12px"><div class="seg" role="tablist" aria-label="Sort"><span class="on">Newest</span><span>Most upvoted</span></div>{f'<label style="position:relative;flex:1 1 220px;max-width:320px"><span style="position:absolute;left:12px;top:12px">{ic("search",18,"#56615B")}</span><input class="inp" style="padding-left:38px" placeholder="Search titles and tags" value="{val}" aria-label="Search this wall"></label>' if search else ''}</div>'''
def batch(ph):
    empty=f'''<div class="card state" style="padding:48px 20px"><span class="stamp" style="font-size:15px">Day zero</span><h2 class="d" style="margin:14px 0 6px;font-size:24px;line-height:30px">Who's joining? Say hi.</h2><p class="meta" style="margin:0 auto 18px;font-size:15px;max-width:26em">Nobody has posted on this wall yet. Tell your batch your name, your area and what you're nervous about.</p><a href="{P(ph,"NewPost.dc.html")}" class="btn pri">Write the first post</a></div>'''
    return bhead(ph,'w')+f'''<div style="max-width:760px">
<div class="vh-b vh-c vh-d">{sortbar(ph)}<div style="display:grid;gap:12px">{BATCH_POSTS(ph)}</div><p class="meta" style="text-align:center;margin:20px 0">You've reached the first post on this wall.</p></div>
<div class="v v-b">{empty}</div><div class="v v-c">{sortbar(ph)}{skel()}</div><div class="v v-d">{sortbar(ph)}{errblock()}</div></div>{fab(ph)}'''
write('Batch.dc.html','My batch wall','batch','My batch',batch,[('a','Posts'),('b','Empty wall'),('c','Loading'),('d','Error')],LINKS,1180,844)

# ---------- BATCHMATES ----------
def mates(ph):
    ppl=[("Ayesha Siddiqui","AS",""),("Fatima Memon","FM",""),("Hamza Ali","HA","sent"),("Hira Khan","HK","you"),("Muhammad Ali Shah","MA","chat"),("Rohan Kumar","RK",""),("Saad Baig","SB",""),("Zainab Farooq","ZF","")]
    def act(s):
        if s=='you': return '<span class="meta" style="font-weight:600">You</span>'
        if s=='sent': return '<span class="btn sm" style="background:#EFE9DC;color:#56615B;cursor:default">Request sent</span>'
        if s=='chat': return f'<a href="#" class="btn sec sm">{ic("msg",16)}Open chat</a>'
        return f'<a href="{P(ph,"Discover.dc.html")}" class="btn sec sm">{ic("msg",16)}Message</a>'
    rows=''.join(f'<li style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-top:1px solid #E2DACB"><span class="av">{i}</span><div style="flex:1"><div style="font-weight:600">{n}</div><div class="meta">Computer Science · BSCS 2027</div></div>{act(s)}</li>' for n,i,s in ppl)
    sk=''.join('<li style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-top:1px solid #E2DACB"><span class="sk" style="width:36px;height:36px;border-radius:999px"></span><div style="flex:1"><div class="sk" style="height:14px;width:40%;margin-bottom:6px"></div><div class="sk" style="height:11px;width:55%"></div></div></li>' for _ in range(6))
    return bhead(ph,'m')+f'''<div style="max-width:760px"><div class="row" style="margin-bottom:12px"><label style="position:relative;flex:1"><span style="position:absolute;left:12px;top:12px">{ic("search",18,"#56615B")}</span><input class="inp" style="padding-left:38px" placeholder="Find a batchmate by name" aria-label="Find a batchmate"></label></div>
<p class="meta" style="margin:0 0 8px">Message anyone. Your first message goes as a request until they accept.</p>
<ul class="card vh-b" style="list-style:none;margin:0;padding:0;overflow:hidden"><li class="lbl" style="padding:10px 16px;background:#EFE9DC">A to Z · 43 members</li>{rows}<li class="meta" style="padding:12px 16px;border-top:1px solid #E2DACB;text-align:center">Showing 8 of 43 · <a href="#" style="font-weight:600">Show more</a></li></ul>
<ul class="card v v-b" style="list-style:none;margin:0;padding:0;overflow:hidden" aria-busy="true">{sk}</ul></div>'''
write('Batchmates.dc.html','Batchmates','batch','My batch',mates,[('a','List'),('b','Loading')],LINKS,1100,844)

# ---------- WALLS ----------
def walls(ph):
    gen=''.join([
     post(ph,"Best canteen near UBIT?","Mostly want something cheap between 11 and 1. Is the one near the Arts Lobby worth the walk?","Rabia Naqvi","RN","Pharmacy · PharmD 2027","40m",11,9,("food",),q=True,pts=4),
     post(ph,"Point 9 timings changed this week?","It left NIPA ten minutes early on Monday and I missed it. Did the schedule change for everyone?","Usman Raza","UR","Business Admin · BBA 2025","3h",18,12,("points","commute"),pts=86),
     post(ph,"Library card: what do you need to bring?","Going to the Dr. Mahmud Husain Library tomorrow. Do I need my student card already or is the fee voucher enough?","Sana Qureshi","SQ","Mass Comm · BS 2027","Yesterday",7,4,("library",),q=True,ans=True,pts=10),
    ])
    dep=''.join([
     post(ph,"Which office handles ID cards?","I've paid my fees but have no student card yet. Where do I go and what should I bring?","Hira Khan","HK","Computer Science · BSCS 2027","1 day",12,3,("id-card","admin"),q=True,ans=True,pts=6),
     post(ph,"PF lab: bring your own laptop or use the lab?","Seniors, for Programming Fundamentals labs do most people use the lab PCs?","Hamza Tariq","HT","Computer Science · BSSE 2027","1 day",5,5,("labs",),q=True,pts=2),
     post(ph,"Free C++ revision sessions on Saturdays","Third-years are running a revision circle in the UBIT seminar room before mids. Open to all first-years.","Kashif Mehmood","KM","Computer Science · BSCS 2024","3 days",31,7,("study",),pts=212),
    ])
    head=lambda which: f'''<div class="row" style="justify-content:space-between;margin-bottom:16px;align-items:flex-end"><div><h1 class="d" style="margin:0;font-size:28px;line-height:34px;font-weight:800">Walls</h1><p class="meta" style="margin:2px 0 0;font-size:14px">{'Open to every KU student.' if which=='g' else 'Only Computer Science students can see this wall.'}</p></div><a href="{P(ph,"NewPost.dc.html")}" class="btn pri dk">{ic("plus",18,"#fff",2.2)}New post</a></div>
<div class="tabs" style="margin-bottom:16px"><a href="#" class="{'on' if which=='g' else ''}">General</a><a href="#" class="{'on' if which=='d' else ''}">Computer Science</a></div>'''
    nores=f'<div class="card state">{ic("search",32,"#56615B")}<h3 class="d" style="margin:4px 0;font-size:19px">No posts match "hostel"</h3><p class="meta" style="margin:0 0 16px;font-size:15px">Try another word, or ask it yourself. Someone has probably wondered the same.</p><a href="{P(ph,"NewPost.dc.html")}" class="btn pri">Ask on the general wall</a></div>'
    return f'''<div style="max-width:760px">
<div class="vh-b vh-c vh-d vh-e">{head('g')}{sortbar(ph)}<div style="display:grid;gap:12px">{gen}</div></div>
<div class="v v-b">{head('d')}{sortbar(ph)}<div style="display:grid;gap:12px">{dep}</div></div>
<div class="v v-c">{head('g')}{sortbar(ph,True,'hostel')}{nores}</div>
<div class="v v-d">{head('g')}{sortbar(ph)}{skel()}</div>
<div class="v v-e">{head('g')}{sortbar(ph)}{errblock()}</div></div>{fab(ph)}'''
write('Walls.dc.html','Walls','walls','Walls',walls,[('a','General wall'),('b','Department wall'),('c','No search results'),('d','Loading'),('e','Error')],LINKS,1080,844)

# ---------- POST DETAIL ----------
def postd(ph):
    def rep(name,ini,where,pts,ago,body,up,acc=False,can_acc=False,lvl=0,on=False,kids=''):
        a=f'<span class="ok">{ic("check",12,"#1F5B45",3)}Accepted answer</span>' if acc else ''
        bg='background:#F2F8F4;border-color:#1F5B45;' if acc else ''
        acts=f'''<div class="row" style="gap:4px;margin-top:8px"><button class="btn ghost sm" aria-pressed="{'true' if on else 'false'}" style="{'background:#1F5B45;color:#fff;' if on else 'border:1px solid #E2DACB;'}">{ic("up",16,"#fff" if on else "#1E2A24",2.2)}{up}</button>{'<button class="btn ghost sm">'+ic("reply",16,"#1F5B45")+'Reply</button>' if lvl==0 else ''}{'<button class="btn sec sm">'+ic("check",16,"#1F5B45",2.4)+'Accept answer</button>' if can_acc else ''}{'<button class="btn ghost sm" style="color:#56615B">Change accepted</button>' if acc else ''}<button class="btn ghost sm" style="color:#56615B;margin-left:auto" aria-label="More actions">{ic("dots",18,"#56615B")}</button></div>'''
        inner=f'''<div class="who" style="margin-bottom:6px"><span class="av s">{ini}</span><b>{name}</b><span class="pts">{pts} pts</span><span>{where} · {ago}</span></div>{a and '<div style="margin-bottom:6px">'+a+'</div>'}<p style="margin:0">{body}</p>{acts}'''
        if lvl==0:
            return f'<div class="card" style="padding:16px;{bg}">{inner}{kids}</div>'
        return f'<div style="margin-top:12px;padding:12px 0 0 16px;border-left:3px solid #E2DACB">{inner}</div>'
    k=rep("Hira Khan","HK","BSCS 2027",6,"20h","Thank you! Are they open on Saturdays?",1,lvl=1)+rep("Kashif Mehmood","KM","BSCS 2024",212,"19h","No, Monday to Friday, and go before 1 pm. The queue gets long after the first week.",4,lvl=1)
    replies=rep("Kashif Mehmood","KM","Computer Science · BSCS 2024",212,"22h","Go to the Student Affairs office in the admin block. Bring a copy of your paid fee voucher, two passport photos and your CNIC or B-form. It took about a week for my card.",12,acc=True,on=True,kids=k)+rep("Sara Iqbal","SI","Computer Science · BSSE 2025",40,"21h","Ask your department office first. Sometimes they collect the forms for the whole batch and you skip the queue.",3,can_acc=True)
    comp=f'''<div class="card" style="padding:16px"><label for="rp" class="lab" style="font-weight:600;display:block;margin-bottom:6px">Your reply</label><textarea id="rp" class="inp" style="min-height:96px;padding:12px 14px;resize:vertical" placeholder="Share what you know. Be kind, be specific."></textarea><div class="row" style="justify-content:space-between;margin-top:8px"><span class="meta">0 / 1,000</span><button class="btn pri sm">Post reply</button></div></div>'''
    menu=f'''<div class="card" role="menu" style="position:absolute;right:0;top:44px;width:200px;padding:6px;box-shadow:0 8px 24px rgba(30,42,36,.18);z-index:2"><a href="{P(ph,"NewPost.dc.html")}" role="menuitem" style="display:flex;gap:10px;align-items:center;min-height:40px;padding:0 10px;border-radius:8px;color:#1E2A24;text-decoration:none">{ic("edit",16)}Edit post</a><span role="menuitem" style="display:flex;gap:10px;align-items:center;min-height:40px;padding:0 10px;color:#56615B">{ic("x",16,"#948A78")}Delete<span class="meta" style="margin-left:auto;font-size:11px">Has accepted answer</span></span></div>'''
    toast=f'<div role="status" style="position:fixed;left:50%;transform:translateX(-50%);bottom:88px;z-index:6;display:flex;gap:10px;align-items:center;padding:12px 16px;border-radius:10px;background:#1E2A24;color:#F7F3EA;font-weight:500;box-shadow:0 8px 24px rgba(30,42,36,.25);white-space:nowrap">{ic("flag",18,"#F5C842")}Reported. The admin will take a look.</div>'
    gone=f'<div class="card state" style="padding:56px 20px">{ic("walls",36,"#56615B")}<h1 class="d" style="margin:6px 0;font-size:24px">This post was removed</h1><p class="meta" style="margin:0 0 16px;font-size:15px">The author deleted it, or the admin removed it.</p><a href="{P(ph,"Walls.dc.html")}" class="btn sec">Back to the wall</a></div>'
    body=f'''<a href="{P(ph,"Walls.dc.html")}" class="row" style="gap:6px;color:#1F5B45;font-weight:600;text-decoration:none;margin-bottom:14px;min-height:36px">{ic("back",18,"#1F5B45",2.2)}Computer Science wall</a>
<article class="card" style="padding:20px;display:grid;grid-template-columns:44px 1fr;gap:14px;border-radius:16px"><div class="vote"><button aria-label="Upvote">{ic("up",18,"#1E2A24",2.2)}</button><b>12</b></div><div style="position:relative"><div class="row" style="gap:6px;justify-content:space-between"><div class="row" style="gap:6px"><span class="q">Question</span><span class="ok">{ic("check",12,"#1F5B45",3)}Answered</span></div><button class="ib" style="width:40px;height:40px" aria-label="Post actions" aria-expanded="false">{ic("dots",18)}</button><div class="v v-c">{menu}</div></div>
<h1 class="d" style="margin:8px 0;font-size:26px;line-height:32px;font-weight:800">Which office handles ID cards?</h1><p style="margin:0 0 12px;font-size:16px;line-height:25px">I've paid my fees but have no student card yet. Where do I go, and what should I bring? Also how long does it usually take?</p>
<div class="row" style="justify-content:space-between"><div class="who"><span class="av s">HK</span><b>Hira Khan</b><span class="pts">6 pts</span><span>Computer Science · BSCS 2027 · 1 day</span></div><div class="row" style="gap:6px"><span class="tag">id-card</span><span class="tag">admin</span></div></div></div></article>
<div class="row" style="justify-content:space-between;margin:24px 0 12px"><h2 class="d" style="margin:0;font-size:21px">3 replies</h2><div class="seg"><span class="on">Top</span><span>Newest</span></div></div>
<div style="display:grid;gap:12px">{replies}{comp}</div>
<p class="meta" style="margin:16px 0 0">Points: an accepted answer gives its author 10 points, and each upvote 2.</p>
<div class="v v-b">{toast}</div>'''
    return f'<div style="max-width:760px"><div class="vh-d">{body}</div><div class="v v-d">{gone}</div></div>'
write('Post.dc.html','Post','walls','Walls / Computer Science',postd,[('a','Question (asker view)'),('b','Reported'),('c','Post menu open'),('d','Post removed')],LINKS,1500,844)

# ---------- NEW POST ----------
def newp(ph):
    wall=lambda t,s,on: f'<label style="display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border:{"2px solid #1F5B45;background:#F2F8F4" if on else "1px solid #E2DACB;background:#FFFDF8"};border-radius:10px;cursor:pointer;flex:1 1 180px"><input type="radio" name="wl" {"checked" if on else ""} style="margin-top:4px;accent-color:#1F5B45;width:18px;height:18px"><span><b style="display:block">{t}</b><span class="meta">{s}</span></span></label>'
    return f'''<div style="max-width:720px">
<a href="{P(ph,"Walls.dc.html")}" class="row" style="gap:6px;color:#1F5B45;font-weight:600;text-decoration:none;margin-bottom:14px;min-height:36px">{ic("x",18,"#1F5B45",2.2)}Cancel</a>
<h1 class="d" style="margin:0 0 16px;font-size:28px;line-height:34px;font-weight:800">New post</h1>
<form class="card" onsubmit="return false" style="padding:24px;display:grid;gap:20px;border-radius:16px">
<fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;margin-bottom:8px">Post on</legend><div class="row" style="gap:8px;align-items:stretch">{wall("My batch","BSCS 2027 only",False)}{wall("Computer Science","Your department only",True)}{wall("General","Every KU student",False)}</div></fieldset>
<div><label for="tt" style="font-weight:600;display:block;margin-bottom:6px">Title</label><input id="tt" class="inp vh-b" value="Which office handles ID cards?"><input class="inp v v-b" style="border:2px solid #A8372A" value="" placeholder="Ask or say something in one line"><div class="row" style="justify-content:space-between;margin-top:6px"><span class="v v-b" role="alert" style="color:#A8372A;font-weight:600;font-size:13px">Add a title. Every post needs one.</span><span class="meta" style="margin-left:auto">31 / 150</span></div></div>
<div><label for="bd" style="font-weight:600;display:block;margin-bottom:6px">Details</label><textarea id="bd" class="inp" style="min-height:140px;padding:12px 14px;resize:vertical;line-height:23px">I've paid my fees but have no student card yet. Where do I go, and what should I bring? Also how long does it usually take?</textarea><div class="meta" style="text-align:right;margin-top:6px">124 / 2,000</div></div>
<div><span style="font-weight:600;display:block;margin-bottom:6px">Tags <span class="meta">(up to 3)</span></span><div class="inp" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 10px;min-height:48px"><span class="tag" style="background:#DCEBE3;color:#1F5B45">id-card {ic("x",12,"#1F5B45",2.4)}</span><span class="tag" style="background:#DCEBE3;color:#1F5B45">admin {ic("x",12,"#1F5B45",2.4)}</span><span class="meta">Add a tag</span></div></div>
<label style="display:flex;gap:12px;align-items:center;padding:14px;border-radius:10px;background:#FCEFC0;cursor:pointer"><span style="width:44px;height:26px;border-radius:999px;background:#1F5B45;position:relative;flex:none"><span style="position:absolute;right:3px;top:3px;width:20px;height:20px;border-radius:999px;background:#fff"></span></span><span><b style="display:block">This is a question</b><span class="meta" style="color:#1E2A24">You can accept the best reply. Its author gets 10 points.</span></span></label>
<div class="row" style="justify-content:flex-end;gap:10px"><a href="{P(ph,"Walls.dc.html")}" class="btn sec">Cancel</a><a href="{P(ph,"Post.dc.html")}" class="btn pri vh-c">Post to Computer Science</a><span class="btn pri v v-c" style="opacity:.8">Posting…</span></div>
</form></div>'''
write('NewPost.dc.html','New post','walls','Walls / New post',newp,[('a','Filled in'),('b','Missing title'),('c','Posting')],LINKS,1080,844)
