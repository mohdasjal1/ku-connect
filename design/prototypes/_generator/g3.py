import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from shell import *
LINKS={'home':'Home.dc.html','batch':'Batch.dc.html','walls':'Walls.dc.html','msgs':'Messages.dc.html','trip':'Trip.dc.html','guide':'Guide.dc.html','more':'More.dc.html','profile':'Profile.dc.html','soon':'Soon.dc.html'}
def P(ph,f): return L(f,ph)
EXTRA='''<style>
.ms{display:grid;grid-template-columns:340px 1fr;gap:0;border:1px solid #E2DACB;border-radius:16px;overflow:hidden;background:#FFFDF8;box-shadow:0 1px 0 #E2DACB,0 2px 0 #E2DACB;min-height:620px}
.ml{border-right:1px solid #E2DACB;background:#FFFDF8}
.ci{display:flex;gap:12px;align-items:center;padding:12px 16px;border-top:1px solid #E2DACB;text-decoration:none;color:#1E2A24}
.ci.on{background:#DCEBE3}
.dot{width:10px;height:10px;border-radius:999px;background:#1F5B45;flex:none}
.cp{display:flex;flex-direction:column;background:#F7F3EA;min-width:0}
.ch{display:flex;gap:12px;align-items:center;padding:12px 16px;border-bottom:1px solid #E2DACB;background:#FFFDF8}
.cb{flex:1;padding:16px;display:flex;flex-direction:column;gap:6px}
.b{max-width:78%;padding:9px 13px;border-radius:16px;line-height:21px}
.b.me{align-self:flex-end;background:#1F5B45;color:#fff;border-bottom-right-radius:6px}
.b.th{align-self:flex-start;background:#FFFDF8;border:1px solid #E2DACB;border-bottom-left-radius:6px}
.tm{font-size:11px;color:#56615B;align-self:center;margin:8px 0}
.cc{display:flex;gap:8px;align-items:flex-end;padding:12px 16px;border-top:1px solid #E2DACB;background:#FFFDF8}
@media (max-width:959px){.ms{display:block;border:0;border-radius:0;box-shadow:none;background:transparent;min-height:0}.ml{border:1px solid #E2DACB;border-radius:10px;overflow:hidden}.cp.full{margin:-16px -16px 0;min-height:calc(100vh - 120px)}.cc{position:sticky;bottom:64px}}
</style>'''
def shell3(*a,**k):
    return shell(*a,**k).replace('</helmet>',EXTRA+'</helmet>')
def write3(name,title,active,crumb,fn,states,dh,ph_h=844):
    for ph in (False,True):
        open(OUT_DIR+'/'+L(name,ph),'w').write(shell3(title,active,crumb,fn(ph),states,ph,LINKS,(390,ph_h) if ph else (1280,dh)))

CHATS=[("Muhammad Ali Shah","MA","BSCS 2027","Let's go together on the 7th then.","2m",True),
       ("Ayesha Siddiqui","AS","BSCS 2027","I'll make the list for W-11 people","1h",False),
       ("Kashif Mehmood","KM","BSCS 2024","Ask me anything about first semester labs","Yesterday",False),
       ("Rabia Naqvi","RN","PharmD 2027","Haha see you at the canteen then","Mon",False)]
def mlist(ph,tab='c',sel=0):
    tabs=f'<div class="tabs" style="padding:0 8px"><a href="{P(ph,"Messages.dc.html")}" class="{"on" if tab=="c" else ""}">Chats</a><a href="#" class="{"on" if tab=="r" else ""}">Requests <span class="cnt" style="position:static;display:inline-grid;margin-left:6px;border:0">2</span></a></div>'
    if tab=='c':
        items=''.join(f'<a href="{P(ph,"Chat.dc.html")}" class="ci{" on" if i==sel and not ph else ""}"><span class="av">{ini}</span><div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b style="font-weight:{700 if un else 600}">{n}</b><span class="meta">{t}</span></div><div class="meta" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;{"color:#1E2A24;font-weight:600" if un else ""}">{m}</div></div>{"<span class=dot aria-label=Unread></span>" if un else ""}</a>' for i,(n,ini,b,m,t,un) in enumerate(CHATS))
    else:
        items=''.join(f'<a href="#" class="ci{" on" if i==0 and not ph else ""}"><span class="av">{ini}</span><div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>{n}</b><span class="meta">{t}</span></div><div class="meta">{w}</div></div></a>' for i,(n,ini,w,t) in enumerate([("Sana Qureshi","SQ","Mass Comm · BS 2027","20m"),("Usman Raza","UR","Business Admin · BBA 2025","3h")]))
    return f'<div class="ml"><div style="padding:16px 16px 0"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h1 class="d" style="margin:0;font-size:24px;line-height:30px;font-weight:800">Messages</h1><a href="{P(ph,"Discover.dc.html")}" class="btn sec sm">{ic("search",16)}Find people</a></div></div>{tabs}{items}</div>'

def chatpanel(ph,mode='live'):
    back=f'<a href="{P(ph,"Messages.dc.html")}" class="ph ib" style="width:40px;height:40px;border:0;background:transparent" aria-label="Back">{ic("back",20)}</a>'
    menu=f'<button class="ib" style="width:40px;height:40px;margin-left:auto" aria-label="Chat options">{ic("dots",18)}</button>'
    head=f'<div class="ch">{back}<span class="av">MA</span><div><b>Muhammad Ali Shah</b><div class="meta">Computer Science · BSCS 2027</div></div>{menu}</div>'
    msgs='''<span class="tm">Request accepted · Sunday</span>
<div class="b me">Hey, which area are you from?</div>
<div class="b th">Gulshan Block 13! You?</div>
<div class="b me">No way, Block 13 too. Near Rab Medical</div>
<span class="tm">Today</span>
<div class="b th">Ayesha is asking who's taking the W-11 on the 7th</div>
<div class="b th">Let's go together on the 7th then.</div>'''
    comp=f'<div class="cc"><textarea class="inp" rows="1" style="min-height:44px;padding:10px 14px;resize:none" placeholder="Write a message" aria-label="Message">Deal. Chowrangi stop at 7:15?</textarea><button class="btn pri" style="width:44px;padding:0" aria-label="Send">{ic("up",20,"#fff",2.4)}</button></div>'
    if mode=='fail':
        msgs+=f'<div class="b me" style="opacity:.75">Deal. Chowrangi stop at 7:15?</div><div class="row" style="align-self:flex-end;gap:6px;color:#A8372A;font-size:13px;font-weight:600">{ic("alert",14,"#A8372A",2.2)}Not sent. <a href="#" style="color:#A8372A">Try again</a></div>'
        comp=comp.replace('>Deal. Chowrangi stop at 7:15?</textarea>','></textarea>')
    if mode=='blocked':
        comp='<div class="cc" style="justify-content:center;text-align:center;flex-direction:column;align-items:center;gap:4px"><b>You blocked Muhammad Ali Shah</b><span class="meta">Neither of you can message the other. <a href="#" style="font-weight:600">Unblock</a></span></div>'
    if mode=='pending':
        head=head.replace('Muhammad Ali Shah','Rabia Naqvi').replace('>MA<','>RN<').replace('Computer Science · BSCS 2027','Pharmacy · PharmD 2027')
        msgs='<span class="tm">Request sent · 10:42 pm</span><div class="b me">Salaam! Saw your canteen question. Want to try the one near Arts Lobby together on day one?</div>'
        comp=f'<div class="cc" style="flex-direction:column;align-items:center;text-align:center;gap:4px;background:#FCEFC0"><b>Waiting for Rabia to accept</b><span class="meta" style="color:#1E2A24">You can send more once she accepts your request.</span></div>'
    dlg=''
    if mode=='confirm':
        dlg=f'''<div style="position:fixed;inset:0;background:rgba(30,42,36,.45);z-index:9;display:grid;place-items:center;padding:16px"><div role="dialog" aria-modal="true" aria-labelledby="bt" class="card" style="max-width:400px;width:100%;padding:24px;border-radius:16px"><h2 id="bt" class="d" style="margin:0 0 8px;font-size:21px">Block Muhammad Ali Shah?</h2><p style="margin:0 0 6px">You won't be able to message each other, and you'll disappear from each other's batchmates list and search.</p><p class="meta" style="margin:0 0 20px">Their posts on walls stay visible. They aren't told you blocked them.</p><div class="row" style="justify-content:flex-end"><button class="btn sec">Cancel</button><button class="btn" style="background:#A8372A;color:#fff">Block</button></div></div></div>'''
    return f'<section class="cp{" full" if ph else ""}">{head}<div class="cb" aria-live="polite">{msgs}</div>{comp}</section>{dlg}'

def reqpanel(ph):
    return f'''<section class="cp" style="padding:24px;gap:16px"><div class="row"><span class="av" style="width:48px;height:48px;font-size:16px">SQ</span><div><b style="font-size:17px">Sana Qureshi</b><div class="meta">Mass Communication · BS 2027</div></div></div>
<div class="b th" style="max-width:100%">Hi! I'm in Mass Comm but want to take a programming elective. Is the UBIT intro course hard for non-CS people?</div>
<p class="meta" style="margin:0">She can't send more until you accept. If you decline, she isn't told.</p>
<div class="row"><button class="btn pri">{ic("check",18,"#fff",2.4)}Accept</button><button class="btn sec">Decline</button><button class="btn ghost" style="color:#A8372A;margin-left:auto">Block</button></div></section>'''

def reqcards(ph):
    def c(n,i,w,m,t): return f'<article class="card" style="padding:16px"><div class="row" style="margin-bottom:10px"><span class="av">{i}</span><div style="flex:1"><b>{n}</b><div class="meta">{w} · {t}</div></div></div><p style="margin:0 0 12px;padding:10px 12px;background:#F7F3EA;border-radius:10px">{m}</p><div class="row"><button class="btn pri sm">Accept</button><button class="btn sec sm">Decline</button><button class="btn ghost sm" style="color:#A8372A;margin-left:auto">Block</button></div></article>'
    return f'''<div style="display:grid;gap:12px"><div class="tabs"><a href="{P(ph,"Messages.dc.html")}">Chats</a><a href="#" class="on">Requests <span class="cnt" style="position:static;display:inline-grid;margin-left:6px;border:0">2</span></a></div>
{c("Sana Qureshi","SQ","Mass Comm · BS 2027","Hi! I'm in Mass Comm but want to take a programming elective. Is the UBIT intro course hard for non-CS people?","20m")}
{c("Usman Raza","UR","Business Admin · BBA 2025","Saw your question about Point 9. I take it daily from NIPA, happy to share timings.","3h")}
<p class="meta">Only you see requests. Declining is silent.</p></div>'''

def messages(ph):
    empty=f'<div class="card state" style="padding:48px 20px">{ic("msg",36,"#56615B")}<h2 class="d" style="margin:6px 0;font-size:21px">No chats yet</h2><p class="meta" style="margin:0 auto 16px;font-size:15px;max-width:24em">Message a batchmate or someone from another department. Your first message goes as a request.</p><div class="row" style="justify-content:center"><a href="{P(ph,"Batchmates.dc.html")}" class="btn pri">See my batchmates</a><a href="{P(ph,"Discover.dc.html")}" class="btn sec">Discover students</a></div></div>'
    sk='<div class="ml" aria-busy="true">'+''.join('<div class="ci"><span class="sk" style="width:36px;height:36px;border-radius:999px"></span><div style="flex:1"><div class="sk" style="height:14px;width:45%;margin-bottom:6px"></div><div class="sk" style="height:11px;width:75%"></div></div></div>' for _ in range(5))+'</div>'
    if ph:
        return f'''<div class="vh-b vh-c vh-d">{mlist(ph)}</div><div class="v v-b">{reqcards(ph)}</div><div class="v v-c">{empty}</div><div class="v v-d">{sk}</div>'''
    return f'''<div class="vh-b vh-c vh-d"><div class="ms">{mlist(ph)}{chatpanel(ph)}</div></div>
<div class="v v-b"><div class="ms">{mlist(ph,'r')}{reqpanel(ph)}</div></div>
<div class="v v-c">{empty}</div><div class="v v-d"><div class="ms">{sk}<section class="cp"></section></div></div>'''
write3('Messages.dc.html','Messages','','Messages',messages,[('a','Chats'),('b','Requests'),('c','Empty'),('d','Loading')],900)

def chat(ph):
    modes=[('a','live'),('b','fail'),('c','confirm'),('d','blocked'),('e','pending')]
    out=''
    for i,m in modes:
        inner=chatpanel(ph,m)
        if not ph: inner=f'<div class="ms">{mlist(ph)}{inner}</div>'
        out+=f'<div class="{"vh-b vh-c vh-d vh-e" if i=="a" else "v v-"+i}">{inner}</div>'
    return out
write3('Chat.dc.html','Chat','','Messages / Muhammad Ali Shah',chat,[('a','Live chat'),('b','Message failed'),('c','Block confirm'),('d','Blocked'),('e','My request pending')],900)

def discover(ph):
    ppl=[("Rabia Naqvi","RN","Pharmacy · PharmD 2027","pend"),("Ahmed Raza Khan","AK","Pharmacy · PharmD 2027",""),("Bilal Ahmed","BA","Pharmacy · PharmD 2024",""),("Mahnoor Abbasi","MA","Pharmacy · PharmD 2026",""),("Daniyal Hussain","DH","Pharmacy · PharmD 2025","chat"),("Iqra Sheikh","IS","Pharmacy · PharmD 2027","")]
    def act(s):
        if s=='pend': return '<span class="btn sm" style="background:#EFE9DC;color:#56615B">Request sent</span>'
        if s=='chat': return f'<a href="{P(ph,"Chat.dc.html")}" class="btn sec sm">{ic("msg",16)}Open chat</a>'
        return f'<a href="#" class="btn sec sm">{ic("msg",16)}Message</a>'
    cards=''.join(f'<li class="card" style="display:flex;gap:12px;align-items:center;padding:14px 16px"><span class="av">{i}</span><div style="flex:1;min-width:0"><b>{n}</b><div class="meta">{w}</div></div>{act(s)}</li>' for n,i,w,s in ppl)
    sel=lambda l,v: f'<label style="flex:1 1 180px"><span class="lbl" style="display:block;margin-bottom:4px">{l}</span><span class="inp" style="display:flex;align-items:center;justify-content:space-between">{v}<span aria-hidden="true">▾</span></span></label>'
    filt=lambda q,d,b: f'''<div class="card" style="padding:16px;display:grid;gap:12px;margin-bottom:16px"><label style="position:relative"><span style="position:absolute;left:12px;top:12px">{ic("search",18,"#56615B")}</span><input class="inp" style="padding-left:38px" placeholder="Search students by name" value="{q}" aria-label="Search students"></label><div class="row" style="gap:12px;align-items:flex-end">{sel("Department",d)}{sel("Batch",b)}</div></div>'''
    head='<h1 class="d" style="margin:0 0 4px;font-size:28px;line-height:34px;font-weight:800">Discover</h1><p class="meta" style="margin:0 0 16px;font-size:15px">Find students across KU. You only see names, departments and batches.</p>'
    grid=f'<ul style="list-style:none;margin:0;padding:0;display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))">{cards}</ul>'
    res=f'<div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="meta"><b style="color:#1E2A24">86 students</b> in Pharmacy</span><a href="#" class="meta" style="font-weight:600;color:#1F5B45">Clear filters</a></div>{grid}'
    dlg=f'''<div style="position:fixed;inset:0;background:rgba(30,42,36,.45);z-index:9;display:grid;place-items:{"end stretch" if ph else "center"};padding:{0 if ph else 16}px"><div role="dialog" aria-modal="true" aria-labelledby="rq" class="card" style="max-width:{"none" if ph else "460px"};width:100%;padding:24px;border-radius:{"16px 16px 0 0" if ph else "16px"}"><div class="row" style="justify-content:space-between;margin-bottom:12px"><h2 id="rq" class="d" style="margin:0;font-size:21px">Message request</h2><button class="ib" style="width:40px;height:40px" aria-label="Close">{ic("x",18)}</button></div><div class="row" style="margin-bottom:14px"><span class="av">AK</span><div><b>Ahmed Raza Khan</b><div class="meta">Pharmacy · PharmD 2027</div></div></div><label for="rm" style="font-weight:600;display:block;margin-bottom:6px">Your first message</label><textarea id="rm" class="inp" style="min-height:110px;padding:12px 14px;resize:vertical;line-height:23px">Salaam! I'm in BSCS 2027 and also from Gulshan. Do you know if Pharmacy and UBIT share any first-year electives?</textarea><div class="row" style="justify-content:space-between;margin:6px 0 14px"><span class="meta">You can send one message. More once Ahmed accepts.</span><span class="meta">112 / 1,000</span></div><div class="row" style="justify-content:flex-end"><button class="btn sec">Cancel</button><button class="btn pri">Send request</button></div></div></div>'''
    toast=f'<div role="status" style="position:fixed;left:50%;transform:translateX(-50%);bottom:88px;z-index:6;display:flex;gap:10px;align-items:center;padding:12px 16px;border-radius:10px;background:#1E2A24;color:#F7F3EA;font-weight:500;white-space:nowrap">{ic("check",18,"#F5C842",2.4)}Request sent to Ahmed</div>'
    limit=f'<div role="alert" class="card" style="display:flex;gap:12px;padding:14px 16px;background:#F6DDD7;border-color:#A8372A;margin-bottom:12px">{ic("alert",20,"#A8372A",2.2)}<div><b style="color:#A8372A">You&#39;ve sent 20 requests today</b><div style="font-size:14px">That&#39;s the daily limit. You can send more tomorrow. Chats you already have still work.</div></div></div>'
    nores=f'<div class="card state">{ic("search",32,"#56615B")}<h3 class="d" style="margin:4px 0;font-size:19px">No one called "Shahzaib" in Pharmacy 2027</h3><p class="meta" style="margin:0 0 16px;font-size:15px">Check the spelling, or try all batches.</p><button class="btn sec">Clear filters</button></div>'
    sk='<div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))">'+'<div class="card" style="display:flex;gap:12px;align-items:center;padding:14px 16px"><span class="sk" style="width:36px;height:36px;border-radius:999px"></span><div style="flex:1"><div class="sk" style="height:14px;width:50%;margin-bottom:6px"></div><div class="sk" style="height:11px;width:70%"></div></div></div>'*6+'</div>'
    first=f'<div class="card state" style="padding:40px 20px">{ic("batch",36,"#1F5B45")}<h2 class="d" style="margin:6px 0;font-size:21px">Meet people outside your batch</h2><p class="meta" style="margin:0 auto 16px;font-size:15px;max-width:26em">Search a name, or pick a department to browse. Seniors are often happy to help freshers.</p><div class="row" style="justify-content:center"><span class="tag">Pharmacy</span><span class="tag">Mass Communication</span><span class="tag">Business Administration</span><span class="tag">Applied Physics</span></div></div>'
    return f'''<div style="max-width:1000px">{head}
<div class="vh-e vh-f vh-g">{filt("","Pharmacy","All batches")}</div>
<div class="v v-e">{filt("Shahzaib","Pharmacy","2027")}{nores}</div>
<div class="v v-f">{filt("","Pharmacy","All batches")}{sk}</div>
<div class="v v-g">{filt("","All departments","All batches")}{first}</div>
<div class="v v-d">{limit}</div>
<div class="vh-e vh-f vh-g">{res}</div>
<div class="v v-b">{dlg}</div><div class="v v-c">{toast}</div></div>'''
write3('Discover.dc.html','Discover','','Discover',discover,[('a','Results'),('b','Send request'),('c','Request sent'),('d','Daily limit'),('e','No results'),('f','Loading'),('g','Before searching')],1000)
