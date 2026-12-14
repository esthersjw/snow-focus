import asyncio
from playwright.async_api import async_playwright
INIT = "window.__msgs=[]; window.webkit={messageHandlers:{snow:{postMessage:m=>window.__msgs.push(m)}}};"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1440,"height":900})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(INIT)
        await pg.goto("" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""); await pg.wait_for_timeout(500)
        await pg.evaluate("SnowApp.setFloor(830); SnowApp.setWindows([{id:5,x:200,y:120,w:600,h:400},{id:9,x:500,y:300,w:500,h:300}])")
        await pg.evaluate("SnowApp.setDock({x:400,y:832,w:640,h:64}); SnowApp.dockStatus('estimate')")
        await pg.evaluate("SnowApp.command('panel','open'); SnowApp.command('try','nearfull')")
        await pg.wait_for_timeout(4000)
        await pg.screenshot(path="native.png")
        msgs = await pg.evaluate("window.__msgs.map(m=>m.type)")
        from collections import Counter; print(Counter(msgs))
        print(await pg.evaluate("window.__msgs.filter(m=>m.type=='hit').slice(-1)[0]"))
        print(errs or "no errors"); await b.close()
asyncio.run(main())
