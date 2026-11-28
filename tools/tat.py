import json
st=json.load(open('build/stage1.json'))
t=[[o['ch'],o['de'],o['pl'],o['alts'],int(o['id'])] for o in sorted(st['tat'],key=lambda o:(o['ch'],len(o['pl'])))]
open('tat.json','w').write(json.dumps(t,ensure_ascii=False,separators=(',',':')))
print(len(t),'Tatoeba sentences')
