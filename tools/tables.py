import json,re,morfeusz2,collections
m=morfeusz2.Morfeusz()
st=json.load(open('build/stage1.json'));lch=st['lch']
base=lambda l:l.split(':')[0]
CS=['nom','gen','dat','acc','inst','loc','voc']
L=[];F=collections.defaultdict(set)
def add(slot,key,form):
    slot.setdefault(key,[])
    if form not in slot[key]:slot[key].append(form)
for lem,ch in sorted(lch.items(),key=lambda x:(x[1],x[0])):
    try:g=m.generate(lem)
    except Exception:g=[]
    # keep only exact lemma (homonym suffixes allowed)
    g=[x for x in g if base(x[1])==lem]
    pos=collections.Counter(x[2].split(':')[0] for x in g)
    kind=None
    if pos.get('ppron12') or pos.get('ppron3'):kind='p'
    else:
        sc={'n':pos.get('subst',0),'a':pos.get('adj',0),'v':pos.get('fin',0)+pos.get('inf',0)+pos.get('praet',0)}
        k_,v_=max(sc.items(),key=lambda x:x[1])
        if v_:kind=k_
    if kind=='n':
        gens=collections.Counter(x[2].split(':')[3] for x in g if x[2].startswith('subst') and len(x[2].split(':'))>3)
        if 'm1' in gens and len(gens)>1 and lem not in('brat','kolega','tata'):
            g=[x for x in g if not(x[2].startswith('subst') and x[2].split(':')[3]=='m1')]
    nt={};at={};vt={}
    for f,l,t,*_ in g:
        F[f.lower()].add(len(L))
        p=t.split(':');k=p[0]
        if kind=='n' and k=='subst':
            for c in p[2].split('.'):add(nt,p[1]+'.'+c,f)
        elif kind=='p' and k.startswith('ppron'):
            for c in p[2].split('.'):
                if 'akc' in p or 'nakc' in p or 'praep' in p or 'npraep' in p or True: add(nt,p[1]+'.'+c,f)
        elif kind=='a' and k=='adj' and p[-1]=='pos':
            num,cases,gens=p[1],p[2].split('.'),p[3].split('.')
            for c in cases:
                for gd in gens:
                    col=('m' if gd in('m1','m2','m3') else gd) if num=='sg' else ('pv' if gd=='m1' else 'pn')
                    if num=='sg' and col=='m' and c=='acc':add(at,'m.acc',f)
                    else:add(at,col+'.'+c,f)
        elif kind=='v':
            if k=='inf':add(vt,'inf',f)
            elif k=='fin':
                pers={'pri':0,'sec':1,'ter':2}[p[2]]+(3 if p[1]=='pl' else 0);add(vt,'fin.'+str(pers),f)
            elif k=='bedzie':
                pers={'pri':0,'sec':1,'ter':2}[p[2]]+(3 if p[1]=='pl' else 0);add(vt,'fut.'+str(pers),f)
            elif k=='praet':
                agl='agl' in p
                gens=p[2].split('.')
                if p[1]=='sg':
                    for gd in gens:
                        col='m' if gd in('m1','m2','m3') else gd
                        add(vt,'praet.'+col+('.agl' if agl else ''),f)
                else:
                    add(vt,'praet.'+('pv' if 'm1' in gens else 'pn'),f)
                    if 'm1' in gens and len(gens)>1: add(vt,'praet.pn',f)
            elif k=='impt':
                pers={'pri':0,'sec':1}[p[2]]+(3 if p[1]=='pl' else 0);add(vt,'impt.'+str(pers),f)
    tab=None
    if kind in('n','p'):
        tab={'t':kind,'sg':['/'.join(nt.get('sg.'+c,[])) for c in CS],'pl':['/'.join(nt.get('pl.'+c,[])) for c in CS]}
    elif kind=='a':
        cols=['m','f','n','pv','pn']
        tab={'t':'a','c':{col:['/'.join(at.get(col+'.'+c,[])) for c in CS] for col in cols}}
        if at.get('m.acc'):tab['c']['m'][3]='/'.join(at['m.acc'])
    elif kind=='v':
        P=lambda key:(vt.get(key) or [''])[0]
        m_=P('praet.m');mag=P('praet.m.agl') or m_;f_=P('praet.f');n_=P('praet.n');pv=P('praet.pv');pn=P('praet.pn')
        past=[]
        if m_:
            past=[mag+'em',f_+'m',mag+'eś',f_+'ś',m_,f_,n_,pv+'śmy',pn+'śmy',pv+'ście',pn+'ście',pv,pn] if f_ else []
        tab={'t':'v','inf':P('inf'),'pres':[P('fin.'+str(i)) for i in range(6)],'fut':[P('fut.'+str(i)) for i in range(6)] if vt.get('fut.0') else [],'past':past,'impt':[P('impt.1'),P('impt.3'),P('impt.4')] if vt.get('impt.1') else []}
    if tab and tab.get('t')=='v':
        for f in tab.get('past',[]):
            if f:F[f.lower()].add(len(L))
    L.append([lem,ch,tab])
# form map: compress indices
Fm={f:sorted(v) for f,v in F.items()}
lex={'L':L,'F':Fm}
s=json.dumps(lex,ensure_ascii=False,separators=(',',':'))
open('lex.json','w').write(s)
print('lemmas',len(L),'forms',len(Fm),'size KB',len(s.encode())//1024)
for name in ['pies','kawa','dobry','być','móc','jechać','on']:
    for x in L:
        if x[0]==name:print(name,json.dumps(x[2],ensure_ascii=False)[:400]);break
