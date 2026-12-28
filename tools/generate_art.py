"""Generate the original SVG illustrations used by NOVA PLAY. Python 3, no dependencies."""
from pathlib import Path
from math import sin, cos, pi
OUT=Path(__file__).resolve().parents[1]/'assets'
OUT.mkdir(parents=True,exist_ok=True)
def p(d,fill,stroke='none',w=1,extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{w}" stroke-linejoin="round" {extra}/>'
def ellipse(x,y,rx,ry,fill,extra=''):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" {extra}/>'
def circle(x,y,r,fill,extra=''):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" {extra}/>'
def group(content,transform=''):
    return f'<g transform="{transform}">{content}</g>'
def star(x,y,r,c):
    return p(f'M{x} {y-r} Q{x+1} {y-1} {x+r} {y} Q{x+1} {y+1} {x} {y+r} Q{x-1} {y+1} {x-r} {y} Q{x-1} {y-1} {x} {y-r}Z',c)
def logo(cx,cy,s,light='#e4ff75',dark='#8caf36'):
    return group(p('M0 -27 L24 -13 L24 13 L0 27 L-24 13 L-24 -13Z',light)+p('M-16 10 V-10 L-9 -14 L13 3 V-10 L18 -7 V12 L10 16 L-11 0 V12Z','#242335')+p('M0 -27 L24 -13 L14 -9 L0 -18 L-14 -10 L-24 -13Z',dark),f'translate({cx} {cy}) scale({s})')
def defs(accent='#9a63ff',light='#e3b8ff',deep='#44236a'):
    return f'''<defs>
    <radialGradient id="bg"><stop stop-color="{accent}" stop-opacity=".7"/><stop offset="1" stop-color="{deep}" stop-opacity="0"/></radialGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8f6ff"/><stop offset=".18" stop-color="#b6abc9"/><stop offset=".38" stop-color="#f1ecff"/><stop offset=".58" stop-color="#615b75"/><stop offset=".78" stop-color="#b8afd0"/><stop offset="1" stop-color="#4f4960"/></linearGradient>
    <linearGradient id="face" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{light}"/><stop offset=".22" stop-color="{accent}"/><stop offset=".72" stop-color="{deep}"/><stop offset="1" stop-color="#20172f"/></linearGradient>
    <linearGradient id="side" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{accent}"/><stop offset=".42" stop-color="{deep}"/><stop offset="1" stop-color="#171522"/></linearGradient>
    <linearGradient id="dark" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5a526d"/><stop offset=".35" stop-color="#272436"/><stop offset=".75" stop-color="#100f1c"/><stop offset="1" stop-color="#49405d"/></linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff5a8"/><stop offset=".2" stop-color="#e7a744"/><stop offset=".4" stop-color="#fff2a1"/><stop offset=".64" stop-color="#a35b1b"/><stop offset=".83" stop-color="#f6c361"/><stop offset="1" stop-color="#81501e"/></linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffdf3"/><stop offset=".5" stop-color="#eee8d7"/><stop offset="1" stop-color="#a5a3a1"/></linearGradient>
    <linearGradient id="lime" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0ffae"/><stop offset=".4" stop-color="#d5ff5d"/><stop offset="1" stop-color="#77aa24"/></linearGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="11"/></filter>
    <filter id="shadow" x="-35%" y="-35%" width="180%" height="190%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>'''
def scene(accent,light,deep):
    s=f'<rect width="400" height="220" fill="{deep}"/><ellipse cx="198" cy="112" rx="230" ry="155" fill="url(#bg)"/>'
    s+=p('M0 192 L400 125 M0 204 L400 143 M0 217 L400 161 M0 230 L400 179 M0 243 L400 197 M0 256 L400 215','none',light,.6,'opacity=".15"')
    s+=p('M-70 0 L160 220 M-20 0 L205 220 M30 0 L250 220 M80 0 L295 220 M130 0 L340 220 M180 0 L385 220','none',light,.6,'opacity=".08"')
    s+=ellipse(202,188,115,13,'#0d0a19','opacity=".6" filter="url(#shadow)"')
    for x,y,r in [(36,50,2),(75,94,1.5),(331,48,3),(364,111,1.5),(50,154,2),(302,29,1.4)]:
        s+=star(x,y,r,light)
    return s
def case_obj():
    s=ellipse(209,181,108,13,'#100921','opacity=".8" filter="url(#shadow)"')
    # Rear handle
    s+=p('M150 76 L150 60 Q150 52 159 50 L204 39 Q211 38 216 43 L227 52 L215 59 L207 51 L164 61 L163 77Z','url(#metal)','#e3c9ff',1)
    s+=p('M163 62 L207 51 L216 57 L173 69Z','url(#dark)')
    # casing planes
    s+=p('M99 88 Q99 81 107 79 L210 51 Q216 49 222 53 L299 79 Q305 82 305 88 L305 148 Q305 153 300 157 L234 190 L104 160 Q98 157 98 151Z','url(#dark)','#b9a2d4',2)
    s+=p('M102 84 L212 52 L302 81 L230 115Z','url(#face)','#e3c6ff',1.8)
    s+=p('M103 89 L231 119 L231 184 L104 155Z','url(#face)','#bc8fff',1.5)
    s+=p('M234 119 L301 86 L301 148 L234 184Z','url(#side)','#8257ba',1.5)
    s+=p('M113 97 L221 122 L221 170 L113 147Z','url(#dark)','#bca4eb',1)
    s+=p('M119 102 L215 125 L215 162 L119 141Z','url(#face)','#7952ac',1)
    s+=p('M104 149 L231 177 L231 184 L104 155Z','url(#metal)')
    s+=p('M235 178 L300 145 L300 151 L235 184Z','url(#metal)')
    s+=p('M239 123 L294 96 L294 139 L239 168Z','url(#dark)','#ab80e9',1)
    s+=p('M244 127 L287 106 L287 135 L244 158Z','url(#side)')
    s+=p('M109 87 L224 114 L231 111 L119 82Z','url(#metal)')
    s+=p('M130 78 L232 106 L241 102 L141 75Z','url(#dark)')
    s+=p('M241 101 L295 79 L286 76 L231 98Z','url(#dark)')
    s+=p('M128 92 L140 95 L140 111 L128 108Z','url(#lime)','#f0ffb3',1)
    s+=p('M198 109 L210 112 L210 127 L198 124Z','url(#lime)','#f0ffb3',1)
    s+=group(logo(0,0,.60),'translate(168 135) skewY(12)')
    for x,y in [(108,95),(109,151),(225,121),(225,175),(296,92),(296,145)]:
        s+=circle(x,y,2,'url(#metal)')
    s+=p('M109 83 L213 54 L286 76','none','#f8e6ff',1.4,'opacity=".75"')
    return s
def wheel_obj(colors,roulette=False):
    s=ellipse(200,167,108,24,'url(#dark)','stroke="#9990a3" stroke-width="2"')
    s+=p('M93 148 L93 161 Q200 206 307 161 L307 147Z','url(#metal)','#54456a',1)
    s+=group(ellipse(0,0,108,108,'url(#gold)' if roulette else 'url(#metal)')+
       ellipse(0,0,101,101,'url(#dark)')+
       ''.join(p(f'M0 0 L{94*cos(2*pi*i/24):.2f} {94*sin(2*pi*i/24):.2f} A94 94 0 0 1 {94*cos(2*pi*(i+1)/24):.2f} {94*sin(2*pi*(i+1)/24):.2f}Z',colors[i%len(colors)],'#ad8351' if roulette else '#413554',1) for i in range(24))+
       ellipse(0,0,68,68,'url(#dark)','stroke="#bd9b60" stroke-width="3"')+
       ellipse(0,0,60,60,'url(#gold)' if roulette else 'url(#face)')+
       ''.join(p(f'M{30*cos(2*pi*i/12):.1f} {30*sin(2*pi*i/12):.1f} L{55*cos(2*pi*i/12):.1f} {55*sin(2*pi*i/12):.1f}','none','#69422b',2) for i in range(12))+
       ellipse(0,0,22,22,'url(#metal)')+ellipse(0,0,11,11,'url(#gold)'), 'translate(200 118) rotate(-8) scale(1 .56)')
    if roulette:s+=circle(262,81,5,'url(#paper)','stroke="#faf1d1" stroke-width="1"')
    else:s+=p('M192 55 L208 55 L200 76Z','url(#lime)','#e5ff9b',1.4)
    return s
def playing_card(x,y,rot,rank,suit,color,scale=1):
    s=p('M-41 -60 Q-41 -66 -34 -66 L34 -66 Q41 -66 41 -58 L41 56 Q41 63 34 63 L-34 63 Q-41 63 -41 56Z','url(#paper)','#f3eee1',1.4)
    s+=p('M-35 -53 L35 -53 M-35 51 L35 51','none','#b8aca0',.7,'opacity=".55"')
    s+=f'<text x="-30" y="-35" fill="{color}" font-family="Georgia,serif" font-size="24" font-weight="bold">{rank}</text><text x="-29" y="-20" fill="{color}" font-family="Georgia,serif" font-size="16">{suit}</text><text x="0" y="24" text-anchor="middle" fill="{color}" font-family="Georgia,serif" font-size="62">{suit}</text>'
    return group(s,f'translate({x} {y}) rotate({rot}) scale({scale})')
def cards_obj(kind='bj'):
    if kind=='bj':return playing_card(173,112,-18,'A','♠','#29213d')+playing_card(232,113,13,'K','♥','#b83351')
    if kind=='hilo':return playing_card(171,112,-16,'7','♣','#29213d')+playing_card(230,114,14,'?','♦','#a44166')+p('M272 70 L279 54 L286 70Z','url(#lime)')
    return playing_card(173,112,-13,'9','♣','#29213d')+playing_card(228,113,14,'8','♦','#b83351')+group(ellipse(0,0,27,10,'url(#gold)')+ellipse(0,-4,27,10,'url(#gold)','stroke="#ffe3a2" stroke-width="1"')+ellipse(0,-4,18,6,'#936023'), 'translate(274 168) rotate(-12)')
def tile(x,y,size,top,face='url(#face)'):
    z=size
    return group(p(f'M0 0 L{z} -{z*.35:.1f} L{z*1.55:.1f} 0 L{z*.55:.1f} {z*.35:.1f}Z',top,'#b5efff',.8)+
      p(f'M0 0 L{z*.55:.1f} {z*.35:.1f} L{z*.55:.1f} {z*.62:.1f} L0 {z*.27:.1f}Z',face,'#4771a0',.7)+
      p(f'M{z*.55:.1f} {z*.35:.1f} L{z*1.55:.1f} 0 L{z*1.55:.1f} {z*.27:.1f} L{z*.55:.1f} {z*.62:.1f}Z','url(#side)','#5481af',.7),f'translate({x} {y})')
def mines_obj():
    s=''
    for row in range(3):
      for col in range(3):
        x=111+col*44+row*17;y=93+row*25-col*8
        s+=tile(x,y,42,'url(#face)' if (row+col)%2 else 'url(#side)')
        if (row,col)!=(1,1):s+=star(x+32,y-1,4,'#a9f6ff')
    s+=group(circle(0,0,21,'url(#dark)','stroke="#a4deed" stroke-width="1.5"')+
       p('M-8 -18 L-5 -25 L6 -25 L9 -17Z','url(#metal)')+p('M2 -25 Q13 -38 20 -29','none','#f5d274',2)+star(21,-30,6,'#ffec93')+
       ellipse(-7,-8,6,3,'#c7e9f9','opacity=".6"'), 'translate(202 85)')
    return s
def rocket_obj():
    s=p('M147 139 Q133 155 108 176 Q136 172 158 156 L178 148Z','url(#gold)')
    s+=p('M153 145 Q138 161 125 170 Q146 163 163 151Z','url(#lime)')
    s+=group(p('M-18 25 L-35 49 L-30 4 L-12 -12Z','url(#face)','#df9ade',1)+
       p('M18 25 L35 49 L30 4 L12 -12Z','url(#side)','#df9ade',1)+
       p('M-18 26 Q-24 -10 0 -52 Q24 -10 18 26 L10 36 L-10 36Z','url(#metal)','#e6ceff',1.5)+
       p('M-13 -23 Q0 -53 0 -52 Q8 -41 14 -22Z','url(#face)','#f6a0d8',1)+
       circle(0,-8,12,'url(#dark)','stroke="#bd96e8" stroke-width="3"')+
       circle(0,-8,7,'url(#face)','stroke="#c7edff" stroke-width="1"')+
       p('M-10 31 L10 31 L7 40 L-7 40Z','url(#dark)'), 'translate(207 109) rotate(43) scale(1.35)')
    s+=star(291,53,6,'#ffd7fa')+star(120,72,4,'#e3a8ff')
    return s
def plinko_obj():
    s=p('M121 54 Q121 45 131 45 L269 45 Q279 45 279 55 L279 166 Q279 174 269 174 L131 174 Q121 174 121 166Z','url(#metal)','#cebbf3',1.5)
    s+=p('M130 55 L270 55 L270 152 L130 152Z','url(#dark)','#8581a4',1)
    for row in range(5):
      for col in range(row+3):
        x=200+(col-(row+2)/2)*17;y=70+row*17
        s+=circle(x,y,3,'url(#metal)')+circle(x-1,y-1,1,'#e9d8ff')
    for col in range(8):
      s+=p(f'M{131+col*17} 153 v15 h15 v-15','url(#face)','#a77fe6',.7)
    s+=circle(197,81,8,'url(#lime)','stroke="#edffb2" stroke-width="1.5"')+circle(197,81,3,'#f8ffda')
    return s
def slots_obj():
    s=p('M110 66 Q110 57 120 54 L245 44 Q255 43 264 50 L294 65 L294 155 Q294 164 283 170 L143 187 L109 166Z','url(#side)','#b998eb',2)
    s+=p('M111 67 L252 53 L279 69 L140 85Z','url(#face)','#d5a5ff',1.3)
    s+=p('M113 72 L275 83 L275 155 L137 177 L113 160Z','url(#face)','#ab8ee0',1.5)
    s+=p('M133 89 L263 79 L263 144 L133 159Z','url(#dark)','#d7bdff',2)
    for i in range(3):
      x=140+i*39
      s+=p(f'M{x} 96 L{x+32} 93 L{x+32} 141 L{x} 145Z','url(#paper)','#bda8d3',1)
      s+=star(x+16,118,10,'#b74a95' if i!=1 else '#e0a526')
    s+=p('M284 98 L302 84 L302 71','none','url(#metal)',6)+circle(302,67,8,'url(#lime)')
    return s
def coin_obj():
    s=ellipse(198,180,69,11,'#1b1020','opacity=".7" filter="url(#shadow)"')
    s+=group(circle(0,0,56,'url(#gold)','stroke="#ffdf91" stroke-width="2"')+
       ''.join(p(f'M{48*cos(i*2*pi/36):.1f} {48*sin(i*2*pi/36):.1f} L{53*cos(i*2*pi/36):.1f} {53*sin(i*2*pi/36):.1f}','none','#84501f',1.4) for i in range(36))+
       circle(0,0,43,'url(#gold)','stroke="#8c551f" stroke-width="2"')+circle(0,0,36,'#d29236','stroke="#ffe49a" stroke-width="1.5"')+
       p('M0 -27 L23 0 L0 27 L-23 0Z','url(#gold)','#7e4c1b',1.2)+p('M0 -27 L0 27 L-23 0Z','#f4bd50'), 'translate(200 110) rotate(-17) scale(.92 1.12)')
    return s
def dice_obj():
    def die(x,y,sc,angle):
      s=p('M0 14 L36 0 L70 17 L35 33Z','url(#paper)','#e5dbe3',1.5)
      s+=p('M0 14 L35 33 L35 69 L0 49Z','url(#metal)','#aca1b7',1.5)
      s+=p('M35 33 L70 17 L70 53 L35 69Z','url(#face)','#a88ed4',1.5)
      for a,b in [(19,16),(35,8),(50,17),(35,25),(35,16),(9,14)]:
        if a!=9:s+=ellipse(a,b,3.8,2.4,'#413449')
      for a,b in [(9,28),(25,53)]:s+=ellipse(a,b,3.1,4,'#514058')
      for a,b in [(44,36),(60,29),(44,54),(60,47)]:s+=ellipse(a,b,3.5,4,'#251b35')
      return group(s,f'translate({x} {y}) rotate({angle}) scale({sc})')
    return die(151,70,1.08,-12)+die(201,116,.9,12)
def build(id,accent,light,deep,art):
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220" role="img">{defs(accent,light,deep)}{scene(accent,light,deep)}{art}</svg>'
    (OUT/(id+'.svg')).write_text(svg,encoding='utf-8')
build('cases','#a75cf4','#e4bcff','#2b1849',case_obj())
build('roulette','#e6674f','#ffc697','#442026',wheel_obj(['#ae3037','#28212a','#bb343b','#28212a','#247f66','#28212a'],True))
build('blackjack','#4baf8b','#b8ffe1','#153b35',cards_obj('bj'))
build('mines','#39a6de','#99efff','#17374e',mines_obj())
build('crash','#d94b91','#ffadd7','#461b3e',rocket_obj())
build('plinko','#657af7','#c3cbff','#222953',plinko_obj())
build('slots','#e59b39','#ffe397','#49301d',slots_obj())
build('wheel','#9258e9','#d9b1ff','#30204f',wheel_obj(['#9b69f5','#e3bc57','#4b42a2','#cf68b7']))
build('coinflip','#d5993d','#ffe5a0','#44311d',coin_obj())
build('dice','#6e71e9','#cccaff','#26234d',dice_obj())
build('hilo','#b255d3','#edb8ff','#3a1d49',cards_obj('hilo'))
build('baccarat','#4ca17f','#b4f2c5','#18392f',cards_obj('baccarat'))
hero=defs('#a65ef7','#eac3ff','#4a236e')
hero+='''<rect width="760" height="360" fill="none"/>
<ellipse cx="402" cy="183" rx="302" ry="168" fill="url(#bg)"/>
<g fill="none" stroke="#cf9fff">
<ellipse cx="413" cy="181" rx="246" ry="126" transform="rotate(-16 413 181)" opacity=".32"/>
<ellipse cx="413" cy="181" rx="272" ry="145" transform="rotate(-16 413 181)" opacity=".18" stroke-dasharray="3 7"/>
<ellipse cx="413" cy="181" rx="305" ry="162" transform="rotate(-16 413 181)" opacity=".11"/>
</g>'''
for x,y,r in [(84,74,3),(141,214,5),(603,66,5),(675,160,3),(568,303,4),(107,287,2),(634,269,2),(266,39,2),(696,88,2)]:
    hero+=star(x,y,r,'#e5c4ff')
hero+=p('M610 105 l10 -5 7 9 -10 5Z','url(#lime)','#e5ff9d',1)
hero+=p('M155 145 l7 -3 5 6 -7 4Z','url(#metal)')
hero+=ellipse(403,298,210,24,'#180b2d','opacity=".8" filter="url(#blur)"')
hero+=group(case_obj(),'translate(84 -25) scale(1.58)')
hero+=p('M591 230 l7 -4 5 6 -7 4Z','url(#lime)')
(OUT/'hero-cases.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 360">'+hero+'</svg>',encoding='utf-8')
for name in ['roulette','blackjack']:
    ac,li,de=('#e6674f','#ffc697','#442026') if name=='roulette' else ('#4baf8b','#b8ffe1','#153b35')
    art=wheel_obj(['#ae3037','#28212a','#bb343b','#28212a','#247f66','#28212a'],True) if name=='roulette' else cards_obj('bj')
    svg=defs(ac,li,de)+'<ellipse cx="405" cy="180" rx="310" ry="163" fill="url(#bg)"/><ellipse cx="405" cy="180" rx="242" ry="117" fill="none" stroke="'+li+'" opacity=".22" transform="rotate(-15 405 180)"/>'+group(art,'translate(94 -32) scale(1.75)')
    (OUT/('hero-'+name+'.svg')).write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 360">'+svg+'</svg>',encoding='utf-8')
