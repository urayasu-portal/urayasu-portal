"""python scripts/validate/check-event-filters.py [path/to/public] [--strict]
未登録は通常は通知、--strict でエラー化。登録済みの壊れた参照は常にエラー。
event_filters.yaml は標準ライブラリで検査できるJSON表記のYAMLに統一する。
"""
import json, sys, re
from pathlib import Path
from html.parser import HTMLParser
from datetime import date

def unique(items):
    obj={}
    for k,v in items:
        if k in obj: raise ValueError(f'キーが重複 {k}')
        obj[k]=v
    return obj

class Listing(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows={}
    def handle_starttag(self,name,attrs):
        a=dict(attrs)
        if name!='a' or a.get('class')!='ev-row':return
        slug=a['href'].rstrip('/').split('/')[-1]
        if slug in self.rows:raise ValueError(f'表示が重複 {slug}')
        self.rows[slug]=a

def check(d,pub):
    for key in ('areas','topics'):
        if len(set(d[key]))!=len(d[key]) or not all(i.strip() for i in d[key]):
            raise ValueError(key+' の候補が空または重複')
    page=Listing()
    page.feed((pub/'events/index.html').read_text(encoding='utf8'))
    missing=set(page.rows)-set(d['articles'])
    errors=[]
    undecided=[]
    future=[]
    def values(k,arr,field):
        if not isinstance(arr,list) or len(set(arr))!=len(arr) or set(arr)-set(d[field]):
            errors.append(f'{k} {field} 値が辞書外または重複')
    for k,v in d['articles'].items():
        if not re.fullmatch('[a-z0-9-]+',k) or not (pub/'posts'/k/'index.html').exists():
            errors.append(k+' 対象記事が存在しない')
            continue
        values(k,v['areas'],'areas')
        values(k,v['topics'],'topics')
        if len(v['areas'])>1 and not v['sessions']:
            errors.append(k+' 複数地域は開催回が必要')
        seen=set()
        for s in v['sessions']:
            if s['area'] not in v['areas']:errors.append(k+' 開催回と地域が不一致')
            values(k,s.get('topics',[]),'topics')
            days=s.get('dates',[])
            if 'dates' in s and (not days or len(days)!=len(set(days))):errors.append(k+' 日付が空または重複')
            for day in days:
                try:
                    if date.fromisoformat(day).isoformat()!=day:raise ValueError
                except (TypeError,ValueError):
                    errors.append(k+' 日付書式')
                    continue
                if k in page.rows:
                    row=page.rows[k]
                    if not any(a<=day and ('data-open' in row or day<=b) for a,b in (slot.split('/') for slot in row['data-spans'].split())):
                        errors.append(k+' 公開日程外 '+day)
            key=(s['area'],s.get('venue'),tuple(sorted(days)),tuple(sorted(s.get('topics',[]))))
            if key in seen:errors.append(k+' 開催回の重複')
            seen.add(key)
        if k in page.rows:
            built=page.rows[k].get('data-choices')
            if not built:
                errors.append(k+' ビルドに分類が反映されない')
            else:
                expected={'areas':v['areas'],'topics':v['topics'],'note':v.get('note'),
                          'sessions':[{col:s.get(col) for col in ('area','topics','dates')} for s in v['sessions']]}
                try:
                    if json.loads(built,object_pairs_hook=unique)!=expected:
                        errors.append(k+' 記事分類の出力不一致。再ビルドして照合')
                except ValueError:
                    errors.append(k+' 記事分類の出力不正')
            if v['sessions'] and set(v['areas'])!={s['area'] for s in v['sessions']}:
                errors.append(k+' 地域に対応する開催回なし')
            if not (any(s.get('topics') for s in v['sessions']) if v['sessions'] else v['topics']):undecided.append(k)
            if not v['areas']:future.append(k)
    return dict(current=len(page.rows),missing=sorted(missing),topicsPending=undecided,areasPending=future,errors=errors)

def reject(result,strict=False):
    return bool(result['errors'] or (strict and any(result[name] for name in ('missing','topicsPending','areasPending'))))

if __name__=='__main__':
    import argparse
    opts=argparse.ArgumentParser()
    opts.add_argument('output',nargs='?',default='public')
    opts.add_argument('--strict',action='store_true')
    args=opts.parse_args()
    d=json.loads(Path('data/event_filters.yaml').read_text(encoding='utf8'),object_pairs_hook=unique)
    result=check(d,Path(args.output))
    print(json.dumps(result,ensure_ascii=False,indent=2))
    sys.exit(int(reject(result,args.strict)))
