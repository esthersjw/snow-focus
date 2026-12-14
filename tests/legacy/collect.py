import asyncio, base64
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1440,"height":900}, device_scale_factor=1)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == 'error' and errs.append('console: ' + m.text[:150]))
        await pg.goto("" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""); await pg.wait_for_timeout(1500)
        print('items', await pg.evaluate("SnowApp.debug.ITEMS.length"))
        await pg.evaluate("SnowApp.command('panel','open')"); await pg.wait_for_timeout(200)
        for _ in range(5):
            await pg.click('[data-try="gift"]'); await pg.wait_for_timeout(150)
        await pg.evaluate("SnowApp.command('panel','close')"); await pg.wait_for_timeout(400)
        print('gifts', await pg.evaluate("JSON.stringify(SnowApp.debug.col.slots.map(g=>g&&g.item))"))
        boxes = await pg.evaluate("SnowApp.debug.giftBoxes.map(b=>({i:b.i,x:b.box.x+b.box.w/2,y:b.box.y+b.box.h*.6}))")
        print('boxes', boxes)
        await pg.screenshot(path="col_tree.png", clip={"x":1040,"y":560,"width":400,"height":340})
        # open first gift by clicking it
        bx = boxes[0]; await pg.mouse.click(bx['x'], bx['y']); await pg.wait_for_timeout(400)
        await pg.screenshot(path="col_open1.png")
        await pg.wait_for_timeout(1300); await pg.screenshot(path="col_open2.png")
        await pg.click('[data-go="close"]'); await pg.wait_for_timeout(300)
        for bxx in boxes[1:]:
            await pg.mouse.click(bxx['x'], bxx['y']); await pg.wait_for_timeout(1500); await pg.click('[data-go="close"]'); await pg.wait_for_timeout(250)
        print('owned', await pg.evaluate("JSON.stringify(SnowApp.debug.col.owned)"))
        print('opened', await pg.evaluate("SnowApp.debug.col.slots"))
        await pg.screenshot(path="col_tree2.png", clip={"x":1040,"y":560,"width":400,"height":340})
        # album
        await pg.evaluate("SnowApp.command('panel','open')"); await pg.click('[data-al="open"]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path="col_album.png")
        await pg.click('[data-alk="sticker"]'); await pg.wait_for_timeout(300); await pg.screenshot(path="col_album2.png")
        await pg.click('[data-al="close"]'); await pg.evaluate("SnowApp.command('panel','close')")
        # postcard: write something, make card, pick stamp & stickers
        await pg.evaluate("SnowApp.command('try','write')"); await pg.wait_for_timeout(2500)
        await pg.mouse.move(400, 400); await pg.mouse.down()
        for i in range(30): await pg.mouse.move(400 + i*8, 400 + (i%10)*6)
        await pg.mouse.up(); await pg.wait_for_timeout(300)
        await pg.click('[data-wr="card"]'); await pg.wait_for_timeout(800)
        st = await pg.query_selector_all('#pcStamps .pi[data-stamp]'); print('stamp choices', len(st))
        if len(st) > 1: await st[1].click(); await pg.wait_for_timeout(600)
        sk = await pg.query_selector_all('#pcStks .pi'); print('sticker choices', len(sk))
        for e in sk[:2]: await e.click(); await pg.wait_for_timeout(200)
        # drag first sticker
        s0 = await pg.query_selector('#pcStkLayer .stk')
        if s0:
            bb = await s0.bounding_box(); await pg.mouse.move(bb['x']+bb['width']/2, bb['y']+bb['height']/2); await pg.mouse.down(); await pg.mouse.move(bb['x']+bb['width']/2+120, bb['y']+bb['height']/2+40, steps=6); await pg.mouse.up()
        await pg.wait_for_timeout(300); await pg.screenshot(path="col_card.png")
        d = await pg.evaluate("SnowApp.debug.exportCard().toDataURL('image/png')")
        open('col_export.png','wb').write(base64.b64decode(d.split(',')[1]))
        print(errs or 'no errors'); await b.close()
asyncio.run(main())
