import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1440,"height":900}, device_scale_factor=1)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""); await pg.wait_for_timeout(800)
        # --- 自定义时长 ---
        await pg.evaluate("SnowApp.command('panel','open')"); await pg.wait_for_timeout(300)
        await pg.click('[data-set="preset"][data-val="custom"]'); await pg.wait_for_timeout(200)
        await pg.fill('[data-dur="0"]', '40'); await pg.press('[data-dur="0"]', 'Tab')
        await pg.fill('[data-dur="1"]', '8'); await pg.press('[data-dur="1"]', 'Tab')
        await pg.fill('[data-dur="2"]', '999'); await pg.press('[data-dur="2"]', 'Tab')
        await pg.wait_for_timeout(300)
        print('custom', await pg.evaluate("JSON.stringify([SnowApp.debug.G.set.preset, SnowApp.debug.G.set.custom])"))
        print('idle label', await pg.evaluate("document.body.innerText.includes('40:00')"))
        await pg.screenshot(path="dur_panel.png")
        await pg.evaluate("SnowApp.command('panel','close')")
        # --- 雪人 ---
        await pg.evaluate("SnowApp.command('try','snowman')"); await pg.wait_for_timeout(1500)
        for _ in range(2):
            await pg.click('[data-sm="new"]'); await pg.wait_for_timeout(900)
        n = await pg.evaluate("SnowApp.debug.snowmen.length"); print('snowmen', n)
        await pg.click('[data-balls="3"]'); await pg.wait_for_timeout(800)
        xs = await pg.evaluate("SnowApp.debug.snowmen.map(o=>Math.round(o.x))"); print('xs', xs)
        # drag first snowman to x=700, lift high mid-drag
        x0 = xs[0]; y0 = 830
        await pg.mouse.move(x0, y0); await pg.mouse.down()
        for i in range(1, 21):
            await pg.mouse.move(x0 + (700 - x0) * i / 20, y0 - 200 * (i/20), steps=1); await pg.wait_for_timeout(16)
        await pg.screenshot(path="sm_lift.png")
        await pg.mouse.up(); await pg.wait_for_timeout(900)
        print('xs after', await pg.evaluate("SnowApp.debug.snowmen.map(o=>Math.round(o.x))"))
        await pg.screenshot(path="sm_multi.png")
        # end rest, snowmen should remain and stay draggable while idle
        await pg.click('#smCard [data-cmd="skip"]'); await pg.wait_for_timeout(600)
        await pg.evaluate("SnowApp.command('stop')"); await pg.wait_for_timeout(400)
        print('phase', await pg.evaluate("SnowApp.debug.G.phase"), 'count', await pg.evaluate("SnowApp.debug.snowmen.length"))
        xs = await pg.evaluate("SnowApp.debug.snowmen.map(o=>Math.round(o.x))")
        await pg.mouse.move(xs[1], 840); await pg.mouse.down(); await pg.mouse.move(xs[1]+150, 760, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(800)
        print('idle drag', xs[1], '->', await pg.evaluate("Math.round(SnowApp.debug.snowmen[1].x)"))
        await pg.reload(); await pg.wait_for_timeout(800)
        print('persist', await pg.evaluate("SnowApp.debug.snowmen.map(o=>[Math.round(o.x),o.balls])"), await pg.evaluate("JSON.stringify(SnowApp.debug.G.set.custom)"))
        await pg.screenshot(path="sm_idle.png")
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
