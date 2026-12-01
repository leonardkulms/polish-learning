import json,re
st=json.load(open('build/stage1.json'))
# Homographs whose other reading is not course vocabulary: keep the sentence only if the German side shows the course meaning.
# ("Czy to dobra droga?" = "der richtige Weg" passed the filter as drogi "teuer".)
HOMO={r'droga|drogę|drodze|drogą|dróg|drogach':r'teuer',r'wina|winy|winę|winą':r'Wein',r'myśli':r'denk|glaub|mein'}
def ok(o):
    for pl,de in HOMO.items():
        if re.search(r'(?<![\wąćęłńóśźż])(%s)(?![\wąćęłńóśźż])'%pl,o['pl'],re.I) and not re.search(de,o['de'],re.I):return False
    return True
src=[o for o in st['tat'] if ok(o)]
t=[[o['ch'],o['de'],o['pl'],o['alts'],int(o['id'])] for o in sorted(src,key=lambda o:(o['ch'],len(o['pl'])))]
open('tat.json','w').write(json.dumps(t,ensure_ascii=False,separators=(',',':')))
print(len(t),'Tatoeba sentences (%d dropped as homographs)'%(len(st['tat'])-len(src)))
