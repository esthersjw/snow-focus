import asyncio
from playwright.async_api import async_playwright
U="" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""
INIT = "window.__msgs=[]; window.webkit={messageHandlers:{snow:{postMessage:m=>window.__msgs.push(m)}}};"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1190,"height":900}, device_scale_factor=2)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(U); await pg.wait_for_timeout(300); await pg.evaluate("localStorage.clear(); localStorage.setItem('sf_welcomed','true')"); await pg.reload(); await pg.wait_for_timeout(800)
        await pg.evaluate("document.querySelector('#panel .fwBody').scrollTop=99999"); await pg.wait_for_timeout(200)
        r = await pg.evaluate("(()=>{const b=document.querySelector('#panel .maker').getBoundingClientRect();return [b.left,b.top,b.width,b.height]})()")
        await pg.screenshot(path="maker.png", clip={"x":r[0]-30,"y":r[1]-20,"width":r[2]+60,"height":r[3]+90})
        pages=[]; pg.context.on("page", lambda np: pages.append(np))
        await pg.click('[data-link*="x.com"]'); await pg.wait_for_timeout(800)
        print("browser opened tabs:", len(pages))
        # native: post message
        p2 = await b.new_page(); await p2.add_init_script(INIT); await p2.goto(U); await p2.wait_for_timeout(1500)
        await p2.evaluate("SnowApp.command('panel','open')"); await p2.wait_for_timeout(300)
        await p2.evaluate("document.querySelector('#panel .fwBody').scrollTop=99999"); await p2.wait_for_timeout(100)
        await p2.click('[data-link*="xiaohongshu"]'); await p2.wait_for_timeout(200)
        print("native msg:", await p2.evaluate("window.__msgs.filter(m=>m.type==='open')"))
        print("errors", errs); await b.close()
asyncio.run(main())
