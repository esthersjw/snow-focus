import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1440,"height":900}, device_scale_factor=1)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""); await pg.wait_for_timeout(1500)
        await pg.evaluate("SnowApp.command('panel','close'); SnowApp.command('set','tree:brush')")
        for _ in range(5): await pg.evaluate("SnowApp.debug.awardGift()")
        await pg.wait_for_timeout(2600)
        tb = await pg.evaluate("SnowApp.debug.tagBox"); print('tagBox', tb)
        await pg.mouse.move(tb['x'] + tb['w']/2, tb['y'] + tb['h']*.6); await pg.wait_for_timeout(300)
        print('swaying on hover', await pg.evaluate("1"))
        await pg.mouse.click(tb['x'] + tb['w']/2, tb['y'] + tb['h']*.6); await pg.wait_for_timeout(1500)
        print('overlay open', await pg.evaluate("!document.getElementById('giftOpen').classList.contains('hidden')"), 'slots', await pg.evaluate("SnowApp.debug.col.slots.filter(Boolean).length"))
        await pg.click('[data-go="close"]'); await pg.wait_for_timeout(400)
        print('tag gone when not full', await pg.evaluate("SnowApp.debug.tagBox"))
        await pg.screenshot(path="tag_brush3.png", clip={"x":1080,"y":430,"width":360,"height":470})
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
