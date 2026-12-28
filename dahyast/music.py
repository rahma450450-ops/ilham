import mido,subprocess,numpy as np,soundfile as sf
from timeline import ST,TOTAL
S='/tmp/claude-0/s/514508536923/scratchpad/audio/'
N=[]  # (t,dur,pitch,vel,inst)
PR=dict(str=48,trem=44,slow=49,vln=40,vc=42,cb=43,pizz=45,harp=46,timp=47,cho=52,ooh=53,brs=61,hrn=60,tbn=57,tpt=56,pno=0,shami=106,koto=107,shaku=77,taiko=116,gtr=30,org=19,bell=14,bass=33,syn=81,pad=89,drum=-1)
def n(t,d,p,v,i): N.append((t,d,p,int(max(1,min(127,v))),i))
def ch(t,d,ps,v,i): [n(t,d,p,v,i) for p in ps]
Dm,Bb,Gm,A,F_,C,Eb=[50,57,62,65],[46,53,58,62],[43,50,58,62],[45,52,57,61],[41,53,57,60],[48,55,60,64],[51,55,58,63]
THEME=[(0,1.5,62),(1.5,.5,65),(2,1,69),(3,1,67),(4,1.5,65),(5.5,.5,64),(6,2,62),(8,1.5,65),(9.5,.5,69),(10,1,74),(11,1,72),(12,1.5,70),(13.5,.5,69),(14,2,69)]
def theme(t,b,i,v,tr=0,end=None):
    for a,d,p in THEME:
        if end is None or t+a*b<end: n(t+a*b,d*b*.96,p+tr,v,i)
def roll(t,d,v0,v1,i='timp',p=38):
    k=int(d*14)
    for j in range(k): n(t+d*j/k,.1,p,v0+(v1-v0)*j/k,i)
def battle(t0,t1,bpm,prog,v=100,gtr=True,mel=None):
    b=60/bpm; t=t0; k=0
    while t<t1-.02:
        c=prog[(k//4)%len(prog)]; r=c[0]
        for s in range(4):
            u=t+s*b/4
            if u<t1: n(u,b/4*.8,[r+24,r+31,r+36,r+31][s] if k%2 else [r+24,r+24,r+31,r+27 if r!=45 else r+28][s],v-14+(s==0)*16,'str'); n(u,b/4*.7,r+12,v-24+(s==0)*16,'vc')
        if gtr:
            for u in ([0,.5,.75] if k%2==0 else [0,.25,.5]): 
                if t+u*b<t1: ch(t+u*b,b*.22,[r-12 if r>=48 else r,(r-12 if r>=48 else r)+7],v-22,'gtr')
        n(t,b*.9,r-12 if r>40 else r,v-6,'bass'); n(t+b/2,b*.4,r-12 if r>40 else r,v-16,'bass')
        n(t,.2,36,v+8,'drum'); n(t+b/2,.2,36 if k%2 else 38,v,'drum'); 
        if k%2: n(t,.2,38,v+10,'drum')
        for s in (0,.5): n(t+s*b,.1,42 if s else 46,v-34,'drum')
        n(t,.3,38 if k%4==0 else 43,v,'taiko')
        if k%4==3: [n(t+b*q/4,.2,45,v-10+q*6,'taiko') for q in range(4)]; 
        if k%16==0: n(t,1.5,49,v,'drum')
        if k%4==0: ch(t,b*3.8,[p+12 for p in c],v-34,'cho'); ch(t,b*.6,c[:3],v,'brs')
        if k%4==2: ch(t+b*.5,b*.3,c[:3],v-12,'brs')
        t+=b;k+=1
    if mel: 
        u=t0
        while u<t1: theme(u,b*2 if mel=='slow' else b,'hrn',v+8,0,t1); theme(u,b*2 if mel=='slow' else b,'tpt',v-6,12,t1); u+=16*b*(2 if mel=='slow' else 1)
def pads(t0,t1,prog,L,v=52,ins=('cho','slow')):
    t=t0;k=0
    while t<t1-.05: d=min(L,t1-t); [ch(t,d*1.04,prog[k%len(prog)],v,i) for i in ins]; t+=L;k+=1
def hitall(t,v=120,c=Dm,d=1.6): ch(t,d,c,v,'brs');ch(t,d,[p+12 for p in c],v-12,'cho');ch(t,d,c,v-8,'str');n(t,d,26,v,'tbn');n(t,.5,36,127,'drum');n(t,2.,49,v,'drum');n(t,.6,36,127,'taiko');n(t,.6,38,120,'timp')
def samurai(t0,t1,b,v=92):
    rf=[(0,62),(.75,63),(1,67),(1.5,69),(2,70),(2.5,69),(3,67),(3.5,63)]; t=t0;k=0
    while t<t1:
        for a,p in rf:
            if t+a*b<t1: n(t+a*b,b*.4,p+(12 if k%2 else 0),v,'shami'); n(t+a*b,b*.4,p-12,v-14,'koto')
        for a,q in ((0,36),(1,43),(1.5,43),(2,36),(2.75,45),(3,43),(3.5,45)):
            if t+a*b<t1: n(t+a*b,.4,q,v+14,'taiko')
        ch(t,b*3.8,[38,45,50],v-22,'tbn'); ch(t,b*3.9,[62,63,69] if k%2 else [62,65,69],v-40,'cho'); t+=4*b;k+=1
s=ST
# S0
ch(0,7.2,[26,38],62,'cb'); ch(1,6,[50,57],40,'cho'); n(2,4,74,46,'bell'); n(5,3,69,42,'bell'); roll(5.4,1.9,30,110)
T0=s['title']; hitall(T0+.35); hitall(T0+2.2,112,Bb); hitall(T0+3.1,122,Dm,2.8); pads(T0+.4,T0+5.8,[Dm],6,58)
# S1 kosmos
a=s['cosmos']; e=s['gate']; pads(a,e-.6,[Dm,Bb,Gm,A,Dm,Bb,F_,C],4.1,50,('cho','slow','cb')); theme(a+1,.95,'vc',74,-12,e-1); theme(s['g_back']+.4,.92,'pno',66,12,e-1)
t=a;k=0
while t<e-1: c=[Dm,Bb,Gm,A,Dm,Bb,F_,C][int((t-a)/4.1)%8]; n(t,.8,c[k%4]+12+(12 if k%8>3 else 0),44,'harp'); t+=.5125;k+=1
# gerbang
g=s['gate']; hitall(g+.3,125,[38,44,50,56],2); ch(g+1,s['reveal']-g-1,[50,51,57],60,'trem'); ch(g+3,s['reveal']-g-3,[62,63,68],58,'trem'); ch(g+1.2,5,[26,33],100,'tbn'); [n(g+1.2+i*.9,.6,36,96+i*3,'taiko') for i in range(9)]; roll(s['reveal']-1.4,1.4,40,122)
hitall(s['reveal'],125,[38,45,51,57],2.4); samurai(s['reveal']+.6,s['g_eyes']-.1,60/104)
n(s['g_eyes']+.1,3,38,60,'pno'); n(s['g_eyes']+1.5,3,62,70,'pno'); ch(s['g_eyes'],7,[38,45],44,'cb'); n(s['face2']+.1,2,69,58,'pno')
# S2
k0=s['katana']; samurai(k0,s['t_exec'],60/140,98); hitall(s['t_exec'],122,[38,45,51,57]); battle(s['t_exec']+.35,s['split']+2.1,150,[Dm,Eb,Dm,A],100,False); hitall(s['split']+2.1,124)
u=s['unhurt']; ch(u+.3,8,[38,50],40,'cb'); n(u+1.4,2.5,74,52,'pno'); n(u+3.2,2.5,69,50,'pno'); n(s['face3']+.2,2,65,56,'pno')
f=s['finger']; ch(f,4.2,[50,57],54,'trem'); [n(f+i*.35,.2,38,60+i*5,'timp') for i in range(12)]; [n(f+i*.175,.1,50+(i%4==3)*3,48+i*2,'str') for i in range(24)]
battle(s['dash'],s['kneel'],166,[Dm,Bb,F_,C,Dm,Bb,Gm,A],112,True,'slow'); hitall(s['hit'],127,Dm,1.2)
# S3
q=s['kneel']; hitall(q+.05,118,[38,44,50,56],3); ch(q+1,5,[26,38],70,'cb'); ch(q+2.5,3.6,[50,51],46,'trem')
l=s['laugh']; ch(l,5.5,[50,56,59,62],82,'org'); ch(l,5.5,[38],92,'org'); ch(l,5.5,[62,63,68],64,'cho'); [n(l+i*.55,.4,36+(i%3==2)*7,96,'taiko') for i in range(10)]
samurai(s['h1b'],s['merge'],60/112,96); ch(s['h1b'],12.4,[38,45],50,'org')
m=s['merge']; ch(m,4,[50,51,57],70,'trem'); ch(m+2,2,[62,63,69],80,'trem'); [n(m+i*.25,.2,36,70+i*3,'taiko') for i in range(16)]; hitall(m+4,127,[38,45,51,57],2)
samurai(s['ult'],s['t_king'],60/126,104); ch(s['ult'],5,[50,57,63],58,'org'); hitall(s['t_king'],127,[38,45,51,57],2.6); ch(s['t_king'],3.2,[38,50],96,'org')
battle(s['redsky'],s['bigslash']+1.2,150,[Dm,Eb,Gm,A],108,True); hitall(s['bigslash']+1.3,127,[38,44,50,56],3); c=s['cutuni']; pads(c,s['hands'],[Dm,Eb],3,96,('cho','slow','org','brs')); [n(c+i*.75,.5,36,112,'taiko') for i in range(8)]
h=s['hands']; ch(h,5.5,[38,50,57],56,'slow'); [n(h+.4+i*.6,.3,38,62,'timp') for i in range(20)]; theme(h+.5,.72,'hrn',72,0,s['fist']); [n(s['smirk']+i*.3,.2,50+(i%4==2)*7,52+i*1.2,'str') for i in range(26)]; ch(s['salah']+3.2,1.2,Dm,100,'brs')
# S4
z=s['fist']; ch(z,3.5,[50,57,62],80,'trem'); roll(z+1.2,2.4,40,122); hitall(z+3.6,124,Dm,.7)
b=s['namaku']; ch(b,5.5,[38],60,'cb'); ch(b+.8,4.5,[62,65],42,'cho'); w=s['walk']; k=0; t=w
while t<s['wind']: v=50+k*1.25; n(t,.16,[50,50,53,50,57,50,53,52][k%8],v,'str'); n(t,.16,[38,38,41,38][k%4],v-4,'vc'); (n(t,.4,38,v+10,'timp') if k%4==0 else None); t+=.225;k+=1
theme(w+.4,.675,'hrn',78,0,s['wind']); ch(w,10.5,[50,57],50,'cho')
battle(s['wind'],s['t_breaker'],172,[Dm,Bb,C,A],114,True); hitall(s['t_breaker'],127,Dm,2.4); roll(s['t_breaker']+1.6,1.4,70,127); battle(s['breaker'],s['kaboom']-.1,172,[Dm,C],120,True)
x=s['kaboom']+.7; hitall(x,127,Dm,3); pads(x+.6,s['fall'],[Dm,Bb,Gm,A,Dm,Bb,F_,A],2.6,98,('cho','slow','brs','org')); theme(x+.6,1.12,'tpt',104,12,s['fall']); theme(x+.6,1.12,'hrn',112,0,s['fall']); [n(x+.6+i*.65,.5,36 if i%2==0 else 43,116,'taiko') for i in range(29)]
y=s['fall']; ch(y,5,Dm,60,'slow'); theme(y+.3,.6,'pno',62,12,s['alone'])
# S5
o=s['alone']; pads(o,s['m1'],[Dm,Gm],5.2,38,('slow','ooh')); theme(o+.8,.85,'pno',58,12,s['m1']); ch(s['m1']+.5,11,[38,39,45],58,'trem'); ch(s['m1']+.5,14,[26],80,'cb'); ch(s['m2'],7.4,[50,51,56,57],62,'cho'); ch(s['m2']+3,4.4,[62,63,68],58,'trem'); n(s['face5']+.4,3,62,54,'pno')
d=s['tbc']; hitall(d+.2,112,Dm,3.4); theme(d+1.2,.4,'shaku',84,0,s['teaser']); r=s['teaser']; [n(r+.4+i*.6,.5,36,98,'taiko') for i in range(3)]; ch(r+.4,2.3,[50,51,57],70,'trem'); hitall(r+2.7,120,[38,44,50,56],.5)
ST2=dict(orch=['str','trem','slow','vc','cb','harp','timp','cho','ooh','hrn','brs','tpt','tbn','pno'],band=['shami','koto','shaku','taiko','gtr','org','bell','bass','drum'])
GAIN=dict(trem=.8,gtr=.72,org=.6,shami=1.05,cho=1.,drum=.92)
PAN=dict(str=48,vc=80,trem=56,hrn=44,tpt=78,tbn=86,harp=36,shami=50,koto=84,gtr=70,pno=60)
def render(name,ins):
    mf=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); mf.tracks.append(tr); C={}; free=[c for c in range(16) if c!=9]
    for i in ins: C[i]=9 if i=='drum' else free.pop(0)
    ev=[]
    for i,c in C.items():
        if i!='drum': ev.append((0,0,mido.Message('program_change',channel=c,program=PR[i])))
        ev.append((0,0,mido.Message('control_change',channel=c,control=10,value=PAN.get(i,64))))
    for t,d,p,v,i in N:
        if i in C and 0<=t<TOTAL: v=int(max(1,min(127,v*GAIN.get(i,1)))); a=int(t*960); q=int((t+max(d,.05))*960); ev+=[(a,2,mido.Message('note_on',channel=C[i],note=int(p),velocity=v)),(q,1,mido.Message('note_off',channel=C[i],note=int(p),velocity=0))]
    ev.sort(key=lambda e:(e[0],e[1])); last=0
    for t,_,m in ev: tr.append(m.copy(time=t-last)); last=t
    mf.save(S+name+'.mid'); subprocess.run(['fluidsynth','-ni','-q','-g','.45','-r','44100','-o','synth.polyphony=512','-F',S+name+'.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',S+name+'.mid'],check=True,capture_output=True)
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(2) as ex: list(ex.map(lambda k:render(k,ST2[k]),ST2))
    for k in ST2: x,sr=sf.read(S+k+'.wav'); print(k,x.shape,np.abs(x).max().round(3))
