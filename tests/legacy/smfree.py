import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1440,"height":900}, device_scale_factor=1)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""); await pg.wait_for_timeout(1200)
        await pg.evaluate("SnowApp.command('panel','close')")
        await pg.evaluate("SnowApp.command('try','snowman')"); await pg.wait_for_timeout(1500)
        await pg.click('[data-sm="new"]'); await pg.wait_for_timeout(900)
        await pg.click('#smCard [data-cmd="skip"]'); await pg.wait_for_timeout(500); await pg.evaluate("SnowApp.command('stop')"); await pg.wait_for_timeout(300)
        sm = await pg.evaluate("SnowApp.debug.snowmen.map(o=>[Math.round(o.x), o.y])"); print('before', sm)
        boxes = await pg.evaluate("Array.from(document.querySelectorAll('canvas')).length")
        # drag snowman 0 to (600, 420), snowman 1 to (300, 250)
        for (i, tx, ty) in [(0, 600, 420), (1, 300, 260)]:
            x0 = sm[i][0]; await pg.mouse.move(x0, 850); await pg.mouse.down()
            for k in range(1, 16): await pg.mouse.move(x0 + (tx - x0) * k / 15, 850 + (ty - 850) * k / 15); await pg.wait_for_timeout(16)
            await pg.mouse.up(); await pg.wait_for_timeout(700)
        print('after', await pg.evaluate("SnowApp.debug.snowmen.map(o=>[Math.round(o.x), Math.round(o.y)])"))
        await pg.screenshot(path="smfree.png")
        await pg.reload(); await pg.wait_for_timeout(1000)
        print('reload', await pg.evaluate("SnowApp.debug.snowmen.map(o=>[Math.round(o.x), o.y])"))
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
