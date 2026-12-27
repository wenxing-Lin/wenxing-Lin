"""Original line art for the site and the GitHub profile. No remote assets."""
from math import pi, exp, sin, cos
from random import Random
from pathlib import Path

MARK = """<path d="M3 23C11 15 21 3 20 7L12 33C11 38 23 20 29 13C30 12 24 33 29 30C35 26 53 2 48 3C43 4 30 34 37 32L58 23" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="56" cy="31" r="2.9" fill="#d76539"/>"""

def svg(width, height, content):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">{content}</svg>'

def ridge():
    # Sample a gently undulating surface. Occlude the back of each crest.
    rng=Random(37)
    waves=[(rng.random()*6,rng.random()*6) for _ in range(8)]
    def height(x,z):
        def hill(cx,cz,wx,wz):
            return exp(-((x-cx)/wx)**2-((z-cz)/wz)**2)
        ripple=sum(5.4/(1.66**n)*sin(x*.088*1.83**n+a+z*2.2)*cos(z*.56*1.64**n+b+x*.01) for n,(a,b) in enumerate(waves[:5]))
        return (91 + z*23 - 97*hill(356-24*z,.9,71,1.42) - 57*hill(181+17*z,1.67,64,1.16)
                - 51*hill(471,2,64,1.7) - 53*hill(275-28*z,3.75,106,1.3)
                - 61*hill(531-37*z,4.65,91,1.65) - 17*hill(101-z*12,3,69,1.6)
                + 6*sin(.034*x+1.9*z)+ 4*cos(.048*x-1.37*z) + ripple)
    skyline=[260]*241
    ridges=[]
    for j in range(84,-1,-1):
        z=j*.08
        line=[]
        parts=[]
        for i in range(241):
            y=height(i*2,z)
            if y<skyline[i]:
                skyline[i]=y
                line.append(f'{i*2},{y:.1f}')
            elif line:
                if len(line)>1: parts.append('M'+' '.join(line))
                line=[]
        if len(line)>1: parts.append('M'+' '.join(line))
        if parts:
            ridges.append(f'<path opacity="{.36+.005*j:.2f}" d="{"".join(parts)}"/>')
    horizon = ' '.join(f'{i*2},{y:.1f}' for i,y in enumerate(skyline))
    return ''.join(ridges), horizon

def panorama(lines, dark=False, full=False):
    color='#aabbd2' if dark else '#2d4656'
    ink='#f0f6fc' if dark else '#17202b'
    sun='#ff9968' if dark else '#de673b'
    lines, horizon = lines
    title=f'''<text x="12" y="101" font-family="Georgia,Times New Roman,serif" font-size="57" letter-spacing="-2" fill="{ink}">Wenxing Lin</text>
    <text x="15" y="139" font-family="Consolas,monospace" fill="{color}" font-size="14">Computer vision · Embedded systems</text>''' if full else ''
    return svg(864 if full else 480,208 if full else 208,f'''{title}
    <defs>
    <clipPath id="sky"><path d="M0 0L{horizon}L480 0Z"/></clipPath>
    <linearGradient id="x"><stop stop-color="white" stop-opacity="0"/><stop offset=".3" stop-color="white"/><stop offset=".84" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
    <linearGradient id="y" x2="0" y2="1"><stop offset=".59" stop-color="white"/><stop offset=".98" stop-color="white" stop-opacity="0"/></linearGradient>
    <mask id="mx"><rect width="480" height="208" fill="url(#x)"/></mask>
    <mask id="my"><rect width="480" height="208" fill="url(#y)"/></mask>
    <style>@media(prefers-reduced-motion:no-preference){{.flock{{animation:fly 18s ease-in-out infinite alternate}} @keyframes fly{{to{{transform:translate(52px,-8px)}}}}}}</style></defs>
    <g transform="translate({382 if full else 0} 0)">
    <circle clip-path="url(#sky)" cx="206" cy="36" r="21" fill="{sun}"/>
    <g mask="url(#mx)"><g mask="url(#my)">
    <g stroke="{color}" stroke-width=".82" fill="none" stroke-linejoin="round">{lines}</g>
    </g></g>
    <g class="flock" fill="none" stroke="{color}" stroke-width="1.45" stroke-linecap="round">
    <path d="M107 54q4 -1 7 3q2 -5 7 -6M134 42q4 -1 6 2q1 -4 5 -5M142 63q4 -1 5 2q1 -3 5 -4"/></g>
    </g>''')

def generate():
    lines=ridge()
    assets=Path('site/assets')
    gh=Path('profile/assets')
    for folder in (gh,assets):
        folder.mkdir(exist_ok=True,parents=True)
    for mode in ('day','night'):
        (gh/f'{mode}.svg').write_text(panorama(lines,mode=='night',True),encoding='utf8')
        (assets/f'{mode}.svg').write_text(panorama(lines,mode=='night'),encoding='utf8')
    marks={
    'vision':'''<g fill="none" stroke="#4282b6" stroke-width="3.5" stroke-linecap="round"><path d="M6 19V8h11m30 0h11v11M6 45v11h11m30 0h11V45"/><rect x="15" y="22" width="23" height="22" rx="1"/><rect x="32" y="16" width="16" height="17" rx="1" fill="#629fda" fill-opacity=".42"/></g>''',
    'phase':'''<g fill="none" stroke="#d4673a" stroke-width="2.2">'''+''.join(f'<ellipse rx="27" ry="11" transform="translate(32 32) rotate({i*20-65})"/>' for i in range(7))+'</g>',
    'labels':'''<g fill="none" stroke="#358b80" stroke-width="3.2">'''+''.join(f'<path transform="rotate({i*60} 32 32)" d="M32 21h21Q45 5 32 7Q27 7 21 10L12 26"/>' for i in range(6))+'</g>'}
    for name,content in marks.items():
        for folder in (gh,assets):
            (folder/f'{name}.svg').write_text(svg(64,64,content),encoding='utf8')
    for dst in (gh,assets):
        (dst/'mark.svg').write_text(svg(62,38,MARK.replace('currentColor','#6385a1')),encoding='utf8')

    for L in (0.035, 0.050, 0.060):
        (gh/f'l{L:.3f}.svg').write_text(phase_sample(L), encoding='utf8')


def phase_sample(L):
    """Projection of wenjie.m using the same RK4 steps as site/circuit.js."""
    def rhs(a,b,x):
        return (-((1.3*x*x - x - 1.3)*a + b)/0.13,
                a/L, 2*x - 1.9*x*x*x + 1.7*a - 2*x*a)
    dt=0.0025
    a,b,x=.1,.1,.2
    trace=[]
    for step in range(1,51201):
        da,db,dx=rhs(a,b,x)
        ea,eb,ex=rhs(a+dt*da/2,b+dt*db/2,x+dt*dx/2)
        fa,fb,fx=rhs(a+dt*ea/2,b+dt*eb/2,x+dt*ex/2)
        ga,gb,gx=rhs(a+dt*fa,b+dt*fb,x+dt*fx)
        a+=dt*(da+2*ea+2*fa+ga)/6
        b+=dt*(db+2*eb+2*fb+gb)/6
        x+=dt*(dx+2*ex+2*fx+gx)/6
        if step>=40000 and step%4==0:
            trace.append(f'{135+(a+7.5)*3.8:.1f},{61-(x-2)*43:.1f}')
    graph=''.join('<path d="M'+' '.join(trace[j:j+81])+'"/>' for j in range(0,len(trace)-1,80))
    return svg(270,154,f'''<g fill="none" stroke="#d56538" stroke-opacity=".53" stroke-linecap="round" stroke-width=".95">{graph}</g>
    <text x="135" y="143" fill="#738397" font-family="Consolas,monospace" font-size="18" text-anchor="middle">L = {L:.3f}</text>''')
