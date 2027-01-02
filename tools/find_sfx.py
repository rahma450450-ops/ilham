"""Cari SFX CC0 di Freesound: cetak kandidat teratas per kueri."""
import requests,re,html,sys,concurrent.futures as cf
def q(s,lo,hi,n=6):
    u='https://freesound.org/search/';r=requests.get(u,params={'q':s,'f':f'license:"Creative Commons 0" duration:[{lo} TO {hi}]','s':'Downloads (most first)'},headers={'User-Agent':'Mozilla/5.0'},timeout=30).text
    o=[]
    for m in re.finditer(r'<div[^>]*class="bw-player"(.*?)>',r,re.S):
        d=dict(re.findall(r'data-([a-z-]+)="([^"]*)"',m[1]))
        o.append((d.get('sound-id'),html.unescape(d.get('title','')),round(float(d.get('duration',0)),1),d.get('num-downloads'),d.get('username'),d.get('mp3')))
    return o[:n]
if __name__=='__main__':
    Q=[l.rstrip('\n').split('|') for l in open(sys.argv[1]) if l.strip()]
    with cf.ThreadPoolExecutor(4) as ex:
        for (k,s,lo,hi),r in zip(Q,ex.map(lambda x:q(x[1],x[2],x[3]),Q)):
            print('##',k,s);[print('  ',*x[:5],sep=' | ') for x in r]
