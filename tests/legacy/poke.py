import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1440,"height":900}, device_scale_factor=2)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""); await pg.wait_for_timeout(1000)
        await pg.evaluate("SnowApp.command('panel','close'); SnowApp.command('try','nearfull')"); await pg.wait_for_timeout(3200)
        await pg.evaluate("SnowApp.command('stop')"); await pg.wait_for_timeout(300)
        info = await pg.evaluate("[...SnowApp.debug.wins.values()].map(e=>{const s=e.s||e; return {x:s.x,y:s.y,w:s.w,v:s.volume()[0]}})")
        print(info)
        s0 = info[0]; y = s0['y'] - 6; vol = lambda: pg.evaluate("[...SnowApp.debug.wins.values()].map(e=>Math.round((e.s||e).volume()[0]))")
        print('vol before', await vol())
        # 慢慢划过第一个窗口顶部的雪
        await pg.mouse.move(s0['x'] - 20, y)
        for k in range(60): await pg.mouse.move(s0['x'] + k * 4, y); await pg.wait_for_timeout(16)
        print('vol after slow', await vol())
        await pg.screenshot(path="poke_slow.png", clip={"x":s0['x']-10,"y":s0['y']-60,"width":420,"height":120})
        # 快速划一下
        await pg.mouse.move(s0['x'] + s0['w'] - 10, y - 2)
        for k in range(10): await pg.mouse.move(s0['x'] + s0['w'] - 10 - k * 30, y + 1); await pg.wait_for_timeout(16)
        await pg.wait_for_timeout(60)
        await pg.screenshot(path="poke_fast.png", clip={"x":s0['x']-10,"y":s0['y']-60,"width":420,"height":160})
        print('vol after fast', await vol())
        await pg.wait_for_timeout(1500)
        print('jact', await pg.evaluate("[...SnowApp.debug.wins.values()].map(e=>(e.s||e).jact)"))
        await pg.screenshot(path="poke_after.png", clip={"x":s0['x']-10,"y":s0['y']-60,"width":420,"height":120})
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
