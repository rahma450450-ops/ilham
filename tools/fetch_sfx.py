"""Unduh SFX & musik CC0 dari Freesound, rapikan, tulis game/sfx/*.mp3 dan CREDITS-SFX.md"""
import requests,re,html,subprocess,os,concurrent.futures as cf
# nama: (id, pengguna, mulai, durasi, volume dB, musik)
L={'whoosh':(420668,'SypherZent',0,.4),'whoosh2':(59988,'qubodup',0,.5),'slash':(840717,'Nomagician',0,.8),'slash2':(547038,'CogFireStudios',0,.9),
'hit1':(458867,'Raclure',0,.5),'hit2':(244513,'JewTwinz',0,.6),'hit3':(332056,'qubodup',0,.5),'cut':(442769,'qubodup',0,.8),'cut2':(420674,'SypherZent',0,.6),
'dodge':(521999,'Kastenfrosch',0,.5),'perfect':(715070,'xkeril',0,1.6),'boom':(587193,'derplayer',0,2.6),'boom2':(587194,'derplayer',0,2.2),'boomS':(145788,'Cyberios',0,.8),
'charge':(610562,'BrickDeveloper171',0,1.8),'ult':(529020,'Euphrosyyn',0,2.6),'impact':(701309,'xkeril',0,2.6),'beam':(362134,'Jofae',0,1.6),'shot':(610283,'BrickDeveloper171',0,.7),'slam':(529396,'bouncyballblue',0,1.6),
'warn':(607943,'BloodPixelHero',0,.5),'roar':(354182,'Jofae',0,2.6),'roar2':(344903,'Aegersum',0,2.2),'glass':(221528,'unfa',0,1.5),'tick':(507715,'prometheus888',0,1.0),'bell':(578551,'nomiqbomi',0,4.5),
'gravity':(856174,'brktkrgll',0,3.2),'ui':(528561,'Jummit',0,.25),'start':(851556,'TommasoMotteran',0,1.4),'level':(528958,'Beetlemuse',0,3.4),'win':(812468,'qubodup',0,6.3),'lose':(564046,'Baltiyar13',0,5.5),
'heal':(876169,'Assetsmith',0,2.2),'parry':(326868,'JohnBuhr',0,1.1),'step':(390764,'d00121058',0,.3),'hurt':(413186,'micahlg',0,.5),'glitch':(251678,'_jack',0,.9),'ice':(880760,'Qvantor',0,1.8),
'm_menu':(559389,'szegvari',0,80),'m_stage':(676998,'SnowFightStudios',0,97.3),'m_boss':(331869,'furbyguy',0,21.4),'m_final':(683261,'Migfus20',0,110)}
H={'User-Agent':'Mozilla/5.0'};os.makedirs('game/sfx',exist_ok=True);tmp=os.environ.get('TMPDIR','/tmp')
def one(k):
    i,u,a,d=L[k];url=f'https://freesound.org/people/{u}/sounds/{i}/';r=requests.get(url,headers=H,timeout=40);t=html.unescape(re.search(r'<title>(.*?)</title>',r.text,re.S)[1]).split(' by ')[0].replace('Freesound - ','').strip()
    assert 'publicdomain/zero' in r.text,(k,'bukan CC0')
    m=re.search(r'data-mp3="([^"]+)"',r.text)[1].replace('-lq.','-hq.');b=requests.get(m,headers=H,timeout=60);b.raise_for_status();p=f'{tmp}/fs_{k}.mp3';open(p,'wb').write(b.content)
    mus=k.startswith('m_');f=f'loudnorm=I=-17:TP=-2' if mus else f'silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:{d},afade=t=out:st={max(.02,d*.72)}:d={d*.28},loudnorm=I=-15:TP=-1.5'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(a),'-i',p]+(['-t',str(d)] if mus else [])+['-af',f,'-ac','2' if mus else '1','-ar','44100','-b:a','96k' if mus else '80k',f'game/sfx/{k}.mp3'],check=True);return f'- `{k}.mp3`: "{t}" oleh {u}, {url} (CC0)'
with cf.ThreadPoolExecutor(6) as ex: R=list(ex.map(one,L))
open('CREDITS-SFX.md','w').write('# Sumber suara\n\nSemua dari Freesound, lisensi Creative Commons 0 (domain publik).\n\n'+'\n'.join(R)+'\n');print(len(R))
