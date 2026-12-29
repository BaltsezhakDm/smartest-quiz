from pathlib import Path
import json
src=Path('src'); out=Path('dist')
questions=json.dumps(json.loads((src/'questions.json').read_text()),ensure_ascii=False).replace('</','<\\/')
def page(role):
    p=(src/f'v2-{role}.html').read_text()
    assets={'/*STYLE*/':'v2-style.css','/*QR*/':'v2-qr.js','/*SHARED*/':'v2-shared.js','/*SCRIPT*/':f'v2-{role}.js'}
    for marker,name in assets.items():
        if marker in p:
            p=p.replace(marker,(src/name).read_text().replace('</script','<\\/script'))
    if role=='host':
        assert '/*QUESTIONS*/' in p
        p=p.replace('/*QUESTIONS*/',questions)
    else:
        assert '/*QUESTIONS*/' not in p and 'questionData' not in p, 'TV cannot embed question bank'
    for marker in [*assets,'/*QUESTIONS*/']:
        assert marker not in p, f'unresolved {marker}'
    return p
host,tv=page('host'),page('tv')
(out/'server').mkdir(parents=True,exist_ok=True)
(out/'.openai').mkdir(parents=True,exist_ok=True)
(out/'index.html').write_text(host)
(out/'server/index.js').write_text('const HOST_HTML='+json.dumps(host,ensure_ascii=False)+';\nconst TV_HTML='+json.dumps(tv,ensure_ascii=False)+';\n'+Path('worker/index.js').read_text())
(out/'.openai/hosting.json').write_text(Path('.openai/hosting.json').read_text())
print('Built separate host and TV pages')
