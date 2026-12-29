#!/usr/bin/env python3
"""Remembers finished films so the next one is different.
film_log.py list | check <storyboard.json> | add <storyboard.json>
storyboard.json: {"title","style","typeface","camera","opening","ending","layouts":[...],"transitions":[...]}  Use short plain phrases."""
import json,sys,pathlib,re
L=pathlib.Path.home()/".claude/motion-films/log.json"
SEED=[]
def load():
    if not L.exists(): L.parent.mkdir(parents=True,exist_ok=True); L.write_text(json.dumps(SEED,indent=1))
    return json.loads(L.read_text())
W=lambda s:{w for w in re.findall(r"[a-z]+",str(s).lower()) if w not in {"a","the","and","of","to","with","on","in","from","into","by","is","its","at"}}
def same(a,b): a,b=W(a),W(b); return bool(a and b) and len(a&b)/min(len(a),len(b))>=.6
def main():
    if len(sys.argv)<2: sys.exit(__doc__)
    films=load(); cmd=sys.argv[1]
    if cmd=="list":
        if not films: print("No films logged yet. Every direction is open.")
        for f in films: print(f"{f['title']}: {f['style']}. Opens: {f['opening']}. Ends: {f['ending']}.")
        return
    new=json.loads(pathlib.Path(sys.argv[2]).read_text()); miss=[k for k in ("title","style","typeface","camera","opening","ending","layouts","transitions") if not new.get(k)]
    if miss: sys.exit("Missing from storyboard: "+", ".join(miss))
    if cmd=="add": films.append(new); L.write_text(json.dumps(films,indent=1,ensure_ascii=False)); print("Logged",new["title"]); return
    if cmd!="check": sys.exit(__doc__)
    bad=0
    for f in films:
        hits=[k for k in ("typeface","opening","ending") if same(new[k],f[k])]+[f"{k}: {x}" for k in ("layouts","transitions") for x in new[k] if any(same(x,y) for y in f[k])]
        if f["style"]==new["style"]: hits=[h for h in hits if h!="typeface"]
        if hits: bad+=1; print(f"Too close to {f['title']}: "+"; ".join(hits))
    print("CHANGE these before building." if bad else "Clear: nothing repeats an earlier film."); sys.exit(1 if bad else 0)
main()
