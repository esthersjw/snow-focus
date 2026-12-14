import asyncio
from playwright.async_api import async_playwright
U="" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""
Q = "SnowApp.debug.chans.map(c=>({k:c.key, lv:+c.lv.toFixed(2), cur:c.cur, els:c.els.filter(Boolean).map(a=>({src:a.src.split('/').pop(), t:+a.currentTime.toFixed(1), d:+(a.duration||0).toFixed(0), vol:+a.volume.toFixed(2), paused:a.paused, err:a.error&&a.error.code}))}))"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); pg = await b.new_page(viewport={"width":1190,"height":900})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(U); await pg.wait_for_timeout(500)
        await pg.evaluate("localStorage.clear(); localStorage.setItem('sf_welcomed','true')"); await pg.reload(); await pg.wait_for_timeout(800)
        await pg.evaluate("SnowApp.command('set','preset:std'); SnowApp.command('start')"); await pg.wait_for_timeout(4000)
        for c in await pg.evaluate(Q): print(c)
        # 跳到快结束，看交接
        await pg.evaluate("(()=>{const c=SnowApp.debug.chans[0]; const a=c.els[c.cur]; a.currentTime=a.duration-3.5})()"); await pg.wait_for_timeout(1800)
        print("mid-handoff:", (await pg.evaluate(Q))[0])
        await pg.wait_for_timeout(3500)
        print("after handoff:", (await pg.evaluate(Q))[0])
        await pg.evaluate("SnowApp.command('pause')"); await pg.wait_for_timeout(3500)
        print("after pause:", [ (c['k'], c['lv'], [e['paused'] for e in c['els']]) for c in await pg.evaluate(Q)])
        print("errors", errs); await b.close()
asyncio.run(main())
