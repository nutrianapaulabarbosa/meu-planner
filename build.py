# gera o index.html hospedado a partir da versão do planner

s=open("fonte/planner.html").read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('initial-scale=1">','initial-scale=1,viewport-fit=cover">\n<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="icon" href="/icon-192.png">\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Planner"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="theme-color" content="#fffdfc"><meta name="robots" content="noindex">')
i=s.index('<meta name="claude:search"');j=s.index('\n',i);s=s[:i]+s[j+1:]
r("</style></head>","""#net{position:fixed;left:50%;translate:-50% 0;top:calc(env(safe-area-inset-top) + 6px);background:var(--blush);border-radius:99px;padding:6px 14px;font-size:13px;z-index:30;box-shadow:0 2px 10px #0002;max-width:88vw}#net[hidden]{display:none}
#entrar{position:fixed;inset:0;z-index:40;background:var(--desk);display:grid;place-items:center;padding:20px;overflow:auto}#entrar form{background:var(--page);border-radius:18px;padding:30px 24px;width:min(400px,100%);box-shadow:0 4px 26px #6b4a4422}#entrar .btn{width:100%}#em{color:var(--deep);margin:12px 0;min-height:1.4em}#entrar input{display:block;width:100%;margin-top:4px;min-height:48px;padding:9px 12px;font-size:16px;color:var(--ink);background:var(--cell);border-radius:10px}
@media(max-width:899px){#paper{padding-top:calc(14px + env(safe-area-inset-top))}#tabs{padding:calc(8px + env(safe-area-inset-top)) 0 calc(8px + env(safe-area-inset-bottom))}#rest,#bbar{bottom:calc(12px + env(safe-area-inset-bottom))}#msg{bottom:calc(14px + env(safe-area-inset-bottom))}#see{padding-top:calc(14px + env(safe-area-inset-top))}}
</style></head>""")
r('<script>\n{\nconst $','<script src="/lib/supabase.js"></script>\n<script src="/nuvem.js"></script>\n<script>\n{\nconst $')
r("'/_blob/'+encodeURIComponent(d.img)","PLANNER.foto(d.img)")
r("/* ---------- eventos ---------- */","PLANNER.redraw=()=>soft();X.sair=async()=>{const m=await PLANNER.sair();if(m)say(m,5000)};\n/* ---------- eventos ---------- */")
r("fetch('biblia/'","fetch('/biblia/'")
r("<p class=\"mut\" style=\"margin-top:6px\">A comparação é com a frequência que você escolheu, até hoje.</p></section>","<p class=\"mut\" style=\"margin-top:6px\">A comparação é com a frequência que você escolheu, até hoje.</p></section>")
r("<span>${+W[a.id]||0}</span></label>`).join('')}</section></div></div>`","<span>${+W[a.id]||0}</span></label>`).join('')}</section><button class=\"lnk\" data-a=\"sair\">Sair deste aparelho</button></div></div>`")
open('index.html','w').write(s)
