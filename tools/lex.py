import json,re,sys,morfeusz2,collections
m=morfeusz2.Morfeusz()
C=json.load(open('build/all.json'))
WRE=r"[\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ-]+"
tok=lambda s:re.findall(WRE,s)
base=lambda l:l.split(':')[0]
CASE={'nom':1,'acc':5,'gen':6,'inst':7,'loc':8,'dat':14,'voc':99}
PLCASE={'nom':9,'acc':9,'gen':11,'inst':18,'loc':99,'dat':99,'voc':99}
def tagch(tag,lemma):
    p=tag.split(':');pos=p[0]
    if pos in('ign','interp'):return 99
    if pos in('ger','pact','ppas','pcon','pant','imps','siebie','winien','brev','burk','xxx'):return 99
    if pos=='impt':return 22
    if pos=='fin': return 21 if 'perf' in p else 3
    if pos in('praet','aglt'):return 12
    if pos=='bedzie':return 17
    if pos=='inf':return 4
    if pos in('adv','adj','adja','adjp') and ('com' in p or 'sup' in p):return 99
    if pos=='qub' and base(lemma)=='by':return 99
    if pos in('subst','adj','depr','ppron12','ppron3','num','numcol'):
        if pos=='numcol':return 99
        num=p[1] if len(p)>1 else 'sg'; cases=p[2].split('.') if len(p)>2 else ['nom']
        tab=PLCASE if num=='pl' else CASE
        c=min(tab.get(x,99) for x in cases)
        if pos.startswith('ppron') and c>1: c=max(c,16) if c!=14 else 14
        if pos=='num': c=max(c,11)
        return c
    return 1
# 1) course lemmas with first chapter
lch={}
HEAD=set()
for c in C:
    for e in c['vo'].split(','):
        e=e.strip()
        if e: HEAD.add(re.split(r"[\s(]",e)[0].lower())
def note(w,ch):
    an=[a for a in m.analyse(w) if a[2][2] not in('ign','interp')]
    bs={base(a[2][1]) for a in an}
    hb={b for b in bs if b.lower() in HEAD}
    keep=hb if hb else bs
    for b in keep:
        if b not in lch or lch[b]>ch: lch[b]=ch
for c in C:
    texts=[x[1] for x in c['s']]+[a for x in c['s'] for a in x[2]]+[r[0] for r in c.get('rd',[])]+[c['vo']]
    for t in texts:
        for w in tok(t): note(w,c['n'])
MAXCH=max(c['n'] for c in C)
print('course lemmas:',len(lch),'chapters:',MAXCH)
# 2) token chapter: min over analyses of max(lemma ch, tag ch)
def wch(w):
    an=m.analyse(w)
    if not an:return 99
    N=max(a[1] for a in an);best={0:0}
    for i,j,(f,l,t,*_) in sorted(an):
        if i not in best:continue
        b=base(l);lc=lch.get(b,lch.get(b.lower(),99))
        c=max(best[i],lc,tagch(t,l))
        if c<best.get(j,99):best[j]=c
    return best.get(N,99)
# 3) Tatoeba
F=sys.argv[1] if len(sys.argv)>1 else "data/Sentence_pairs_in_Polish-German.tsv"
byde=collections.OrderedDict()
for line in open(F,encoding='utf-8'):
    p=line.rstrip('\n').split('\t')
    if len(p)<4:continue
    pid,pl,did,de=p
    g=byde.setdefault(did,{'de':de,'pl':[] ,'ids':[]})
    if pl not in g['pl']:g['pl'].append(pl);g['ids'].append(pid)
out=[];seenpl=set()
for did,g in byde.items():
    best=None
    for pl,pid in zip(g['pl'],g['ids']):
        ws=tok(pl)
        if not(2<=len(ws)<=12) or re.search(r'\d',pl) or re.search(r'\d',g['de']):continue
        ch=max(wch(w) for w in ws)
        if ch<=MAXCH and (best is None or ch<best[0]): best=(ch,pl,pid)
    if best and best[1] not in seenpl:
        seenpl.add(best[1])
        out.append({'ch':best[0],'de':g['de'],'pl':best[1],'alts':[x for x in g['pl'] if x!=best[1]],'id':best[2],'did':did})
print('Tatoeba sentences at course level:',len(out))
print(collections.Counter(o['ch'] for o in out))
json.dump({'lch':lch,'tat':out},open('build/stage1.json','w'),ensure_ascii=False)
