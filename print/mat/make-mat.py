"""The third-edition playing mat, made from the second (images/fools-court-mat.svg).

    pip install fonttools && python3 make-mat.py

Keeps the scoring track, ring and painting. Changes the last-night marks to one
for each number of players, the sway panel to five plain boxes, and the ground
so the painting stays inside the track. Writes the SVG in printing files/v4;
render that at 4440 x 3840 for 14.8 x 12.8 in at 300 DPI (in a browser, set the
svg to 1480 x 1280 px and screenshot at 3x). The mat itself is
14 x 12 in; the drawing keeps clear of corners rounded by up to an inch.
"""
import os, tempfile
from pathlib import Path
HERE = Path(__file__).resolve().parent
TMP = os.path.join(tempfile.gettempdir(), 'night-lora.ttf')
import re,math
s=open(HERE.parent/'images'/'fools-court-mat.svg').read()
G,INK,P='#C6A24C','#0B0E2A','#F0E7D4'
U="font-family=\"UncialAntiqua, 'Uncial Antiqua', Georgia, serif\""; L='font-family="MatLora, Lora, Georgia, serif"'
AG={'C':'#ac82b6','D':'#cfa848','H':'#d9776d','S':'#9aa8bd'}
def T(t,x,y,z,fill=P,f=U,sp=0,ex='',halo=0):
    h=f'<text x="{x:.1f}" y="{y:.1f}" {f} font-size="{z}" text-anchor="middle" letter-spacing="{sp}" fill="none" stroke="{INK}" stroke-width="{halo}" stroke-linejoin="round" opacity="0.6" {ex}>{t}</text>' if halo else ''
    return h+f'<text x="{x:.1f}" y="{y:.1f}" {f} font-size="{z}" text-anchor="middle" letter-spacing="{sp}" fill="{fill}" {ex}>{t}</text>'
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
_f=TTFont(HERE.parent/'rulebook'/'assets'/'UncialAntiqua-Regular.ttf'); _g=_f.getGlyphSet(); _c=_f.getBestCmap(); _u=_f['head'].unitsPerEm
def N(t,x,cy,z,fill=P):
    t=str(t); b=[]
    for ch in t:
        if ch.isdigit():
            p=BoundsPen(_g); _g[_c[ord(ch)]].draw(p); b.append(p.bounds)
    mid=(min(q[1] for q in b)+max(q[3] for q in b))/2/_u if b else .25
    return T(t,x,cy+mid*z,z,fill)
marks={}
i=s.index('Who holds sway</text>')
for m in re.finditer(r'<g transform="translate\([^"]*\) scale\([\d.]+\)" fill="(#\w+)"[^>]*>(.*?)</g>',s[i:],re.S):
    marks[[k for k,v in AG.items() if v==m[1]][0]]=m[2]
assert len(marks)==4
# keep everything up to and including the ring path, then redraw nodes, title, legend
j=s.index('<circle cx="1144.33"'); head=s[:j]
im=re.search(r'<image x="0" y="0" width="1400" height="1200" ',head); assert im
head=head.replace(im[0],'<image x="108" y="108" width="1184" height="984" clip-path="url(#hall)" ',1)
v='<rect x="0" y="0" width="1400" height="1200" fill="url(#vig)"/>'; assert v in head
head=head.replace(v,'<rect x="108" y="108" width="1184" height="984" rx="8" fill="url(#vig)"/>')
head=head.replace('<clipPath id="trim">','<clipPath id="hall"><rect x="108" y="108" width="1184" height="984" rx="8"/></clipPath><clipPath id="trim">',1)
title=''.join(m[0] for m in re.finditer(r"<text [^>]*font-size=\"88\"[^>]*>The Fool's Court</text>",s)); assert title.count('<text')==2
nodes=[(1144.33,577.93),(1144.33,758.07),(1025.27,914.07),(819.06,1004.14),(580.94,1004.14),(374.73,914.07),(255.67,758.07),(255.67,577.93),(374.73,421.93),(580.94,331.86),(819.06,331.86),(1025.27,421.93)]
ENDS={6:3,8:4,10:5,12:6}   # two nights as steward for everyone at the table
o=''
for n,(x,y) in enumerate(nodes,1):
    e=ENDS.get(n)
    o+=f'<circle cx="{x}" cy="{y}" r="40" fill="{INK}" opacity="0.9"/>'
    if e:
        o+=f'<circle cx="{x}" cy="{y}" r="48" fill="none" stroke="{G}" stroke-width="1.1" opacity="0.6"/><circle cx="{x}" cy="{y}" r="40" fill="{G}" opacity="0.16"/><circle cx="{x}" cy="{y}" r="40" fill="none" stroke="{G}" stroke-width="3.2"/>'
        o+=N(n,x,y-5,42,G)
        w=104; o+=f'<rect x="{x-w/2}" y="{y+33}" width="{w}" height="31" rx="15.5" fill="{INK}" stroke="{G}" stroke-width="1.8"/>'
        o+=T(f'{e} players',x,y+54.5,17,P,L,0.2,'font-weight="600" font-style="italic"')
    else:
        o+=f'<circle cx="{x}" cy="{y}" r="40" fill="none" stroke="{G}" stroke-width="1.5" opacity="0.6"/>'+N(n,x,y,42)
# legend: five boxes, nothing to look up
BB={'C':(0,95,18,82),'D':(3,97,7,92),'H':(8,92,12,96),'S':(27,73,6,97)}
BW,BH,GX=128,122,14; W=2*BW+GX+48; H=66+3*BH+2*GX+24; X=700-W/2; Y=668-H/2+4
for qx in (X,X+W):
    for qy in (Y,Y+H): assert ((qx-700)/420)**2+((qy-668)/308)**2<1
o+=f'<rect x="{X}" y="{Y}" width="{W}" height="{H}" rx="10" fill="{INK}" opacity="0.84"/><rect x="{X}" y="{Y}" width="{W}" height="{H}" rx="10" fill="none" stroke="{G}" stroke-width="1.8" opacity="0.9"/><rect x="{X+6}" y="{Y+6}" width="{W-12}" height="{H-12}" rx="6" fill="none" stroke="{G}" stroke-width="0.8" opacity="0.42"/>'
o+=T('Who holds sway',700,Y+44,27,G,U,2)
for r,(k,name) in enumerate([('C','Fools'),('D','Merchants'),('H','Lovers'),('S','Assassins'),(None,'No Sway')]):
    x=X+24+(r%2)*(BW+GX) if k else 700-BW/2; y=Y+66+(r//2)*(BH+GX); c=AG.get(k,P)
    o+=f'<rect x="{x}" y="{y}" width="{BW}" height="{BH}" rx="7" fill="{INK}" opacity="0.8"/><rect x="{x}" y="{y}" width="{BW}" height="{BH}" rx="7" fill="none" stroke="{c}" stroke-width="1.8" opacity="0.9"/>'
    if k:
        a_,b_,t0,b0=BB[k]; sc=min(66/(b0-t0),78/(b_-a_)); mx=x+BW/2; my=y+48
        o+=f'<g transform="translate({mx-(a_+b_)/2*sc:.2f},{my-(t0+b0)/2*sc:.2f}) scale({sc:.4f})" fill="{c}" opacity="0.9">{marks[k]}</g>'
        o+=T(name,x+BW/2,y+108,16.5,c,U,0.4)
    else: o+=T('No',x+BW/2,y+56,30,c,U,1)+T('Sway',x+BW/2,y+88,30,c,U,1)
# The mat is cut with well-rounded corners, so the track turns on a wider curve
# than the second edition's, and the four corner numbers move in with it.
R,TIGHT,IN=66,30,6
def widen(m):
    x1,y1,cx,cy,x2,y2=map(float,m.groups())
    out=lambda p,c: c+(p-c)/TIGHT*R
    return f'{out(x1,cx):.2f},{out(y1,cy):.2f} A{R},{R} 0 0 1 {out(x2,cx):.2f},{out(y2,cy):.2f}'
n_=r'(-?[\d.]+)'
head,k=re.subn(n_+','+n_+' Q'+n_+','+n_+' '+n_+','+n_,widen,head); assert k==8,k
frame='<rect x="24" y="24" width="1352" height="1152" rx="30"'; assert frame in head
head=head.replace(frame,frame.replace('rx="30"',f'rx="{R}"'))
for num,dx,dy in (('0',1,1),('14',-1,1),('25',-1,-1),('39',1,-1)):
    head,k=re.subn(r'<text x="(66\.0|1334\.0)" y="([\d.]+)"([^>]*>'+num+'</text>)',
        lambda m: f'<text x="{float(m[1])+dx*IN}" y="{float(m[2])+dy*IN:.1f}"'+m[3],head); assert k==1,(num,k)
title=title.replace('y="250.0"','y="186.0"')
out=head+o+title+'</g></svg>'

# the night labels are set in Lora: embed just those letters so the file prints the same anywhere
import subprocess,base64
subprocess.run(['pyftsubset',str(HERE.parent/'rulebook'/'assets'/'Lora-Italic-Variable.ttf'),'--text=0123456789 players',f'--output-file={TMP}'],check=True)
_b=base64.b64encode(open(TMP,'rb').read()).decode()
out=out.replace('MatLora, Lora, Georgia, serif','NightLora, Lora, Georgia, serif').replace('<defs>','<defs><style>@font-face{font-family:"NightLora";font-weight:400 700;font-style:italic;src:url(data:font/ttf;base64,'+_b+')}</style>',1)
open(HERE.parent/'printing files'/'v4'/'playing-mat'/'fools-court-mat.svg','w').write(out)
