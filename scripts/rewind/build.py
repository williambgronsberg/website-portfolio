"""Builds public/rewind/data.js: the line history of every portfolio, oldest to newest.

usage: python3 build.py <My_Portfolio_v2.0.0 clone> <nerdy_cmd clone> <website-portfolio clone> <data.js>

The dates and the lines come from git. Commits don't say in which order lines were
typed, so inside a commit the order is reconstructed: hero first, then down the page.
"""
import json,re,sys
import rewind as R
P,N,SITE,OUT=[a.rstrip('/') for a in sys.argv[1:5]]; P+='/'; N+='/'
rd=lambda p:[R.clean(l) for l in open(p,encoding='utf-8',errors='replace').read().replace('\r','').rstrip('\n').split('\n')]
C=[];F=[]
def snap(name,date,subj,shot,files):
    t=len(C)
    for f in F:
        for e in f['w']:
            if e[1] is None: e[1]=t
    add=0
    for label,p in files:
        L=rd(p); add+=len(L); F.append(dict(names=[[t,label]],w=[[t,None,l] for l in L]))
    C.append(dict(d=date,a='William',s=subj,add=add,rm=0,era=name,approx=1))
snap('School portfolio','2024','My first portfolio, made in class',0,[('bilder.html',P+'portfolio-v1/bilder.html'),('bildeprojecter.html',P+'portfolio-v1/bildeprojecter.html'),('style.css',P+'portfolio-v1/style.css'),('script.js',P+'portfolio-v1/script.js')])
import glob
snap('Version 1.0','2024','The first one with my own design',0,[('index.html',P+'v_1.0.0/index.html')]+[(x.split('/')[-1],x) for x in sorted(glob.glob(P+'v_1.0.0/style/*.css'))])
snap('Version 3 draft','2025-05-25','Start over: just my name',0,[('index.html',P+'index-old-v3.html')])
snap('nerdy-cmd','2025-08-11','A portfolio you type commands into',0,[('nerdy-cmd.html',N+'nerdy-cmd.html')])
AU={'sneakyturtle270508':'William','William Berge Grønsberg':'William','william':'William','github-actions[bot]':'Release bot'}
def repo(path,era,keep=None):
    c,fs,_=R.weave(path)
    if keep: fs=[f for f in fs if any(n and re.search(keep,n) for _,n in f['names'])]
    n=len(c); touched=set(range(n))
    if keep: touched={e[i] for f in fs for e in f['w'] for i in(0,1) if e[i] is not None}
    order=sorted(touched); off=len(C); mp={t:off+i for i,t in enumerate(order)}
    nxt=lambda t:next((mp[x] for x in order if x>=t),off+len(order)-1)
    for f in F:
        for e in f['w']:
            if e[1] is None: e[1]=off
    for t in order:
        x=c[t]; C.append(dict(d=x['d'],a=AU.get(x['a'],x['a']),s=x['s'],h=x['h'],add=0,rm=0,era=era))
    for f in fs:
        f['names']=[[nxt(t),n] for t,n in f['names']]
        for e in f['w']:
            e[0]=mp[e[0]]; e[1]=None if e[1] is None else mp[e[1]]
        F.append(f)
repo(P,'Version 2.0',r'^(index\.(html|php)|style\.css|script\.js|new-page\.html|aboutmeside\.html)$')
repo(SITE,'williambgronsberg.no')
n=len(C)
for c in C: c['add']=c['rm']=0
for f in F:
    for e in f['w']:
        C[e[0]]['add']+=1
        if e[1] is not None: C[e[1]]['rm']+=1
# Reconstructed typing order inside a commit: hero first, then down the page.
PRI=[r'index\.(html|php)$|HomeView\.vue$|bilder\.html$|nerdy',r'home\.css$|^style\.css$',r'SiteNav',r'EditorialSection',r'ContentCard',r'SiteFooter',r'\.vue$',r'\.css$',r'\.html$',r'src/',r'']
def pri(nm): return next(i for i,p in enumerate(PRI) if re.search(p,nm))
ev={}
for fi,f in enumerate(F):
    nm=[x for _,x in f['names'] if x][-1]; L=f['w']
    hero=next((i for i,e in enumerate(L) if re.search(r'class="hero|^\s*\.hero\b|<body|<template>',e[2])),0)
    for i,e in enumerate(L):
        k=(pri(nm),fi,(i-hero)%len(L))
        ev.setdefault(e[0],[]).append((k,e,0))
        if e[1] is not None: ev.setdefault(e[1],[]).append((k,e,1))
for t,xs in ev.items():
    # old portfolios are cleared first, then the new one is written
    wipe=t>0 and C[t]['era']!=C[t-1]['era']
    xs.sort(key=lambda x:((not x[2]) if wipe else 0,x[0]))
    for r,(_,e,w) in enumerate(xs): e.append((w,r))
files=[]
for f in F:
    q=[dict((w,r) for w,r in e[3:]) for e in f['w']]
    files.append(dict(n=f['names'],b=[e[0] for e in f['w']],d=[n if e[1] is None else e[1] for e in f['w']],p=[x[0] for x in q],q=[x.get(1,0) for x in q],l=[e[2] for e in f['w']]))
s=json.dumps(dict(commits=C,files=files),ensure_ascii=False,separators=(',',':'))
open(OUT,'w').write('// Made by scripts/rewind/build.py. Line history of every portfolio.\nwindow.REWIND='+s.replace('</','<\\/').replace('\u2028','')+';\n')
print(n,'commits',sum(len(f['l']) for f in files),'lines')
