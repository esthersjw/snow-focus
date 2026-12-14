import asyncio
from playwright.async_api import async_playwright
U="" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1190,"height":773})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        msgs=[]
        await pg.goto(U); await pg.wait_for_timeout(500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(700)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('sf_settings2'))")
        print("defaults tree", st['tree'], "autoNext", st['autoNext'])
        await pg.evaluate("SnowApp.command('panel','close')")
        tb = await pg.evaluate("SnowApp.debug.tree.box")
        cx, cy = tb['x']+tb['w']/2, tb['y']+tb['h']*.55
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(300)
        vis = await pg.is_visible('#quick'); txt = await pg.inner_text('#quick')
        print("quick open:", vis, "|", txt.replace('\n',' / '))
        qr = await pg.evaluate("(()=>{const b=document.getElementById('quick').getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]})()")
        print("quick rect", [round(v) for v in qr], "tree x", round(tb['x']))
        await pg.screenshot(path="quick_idle.png")
        await pg.click('#quick [data-cmd="start"]'); await pg.wait_for_timeout(400)
        print("after start: phase", await pg.evaluate("SnowApp.debug.G.phase"), "quick visible", await pg.is_visible('#quick'))
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(300)
        print("focus menu:", (await pg.inner_text('#qBtns')).replace('\n',' / '))
        await pg.screenshot(path="quick_focus.png")
        await pg.click('#quick [data-cmd="pause"]'); await pg.wait_for_timeout(200)
        print("phase", await pg.evaluate("SnowApp.debug.G.phase"))
        # auto-hide after mouse leaves
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(200)
        await pg.mouse.move(100,500); await pg.wait_for_timeout(9000)
        print("auto hidden:", not await pg.is_visible('#quick'))
        # more settings link
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(200)
        await pg.click('#quick [data-q="more"]'); await pg.wait_for_timeout(200)
        print("panel open:", await pg.is_visible('#panel'), "quick closed:", not await pg.is_visible('#quick'))
        # rest phase menu with autoNext
        await pg.evaluate("SnowApp.command('panel','close'); SnowApp.command('set','rest:melt'); SnowApp.command('start'); SnowApp.command('skip'); SnowApp.command('skip')"); await pg.wait_for_timeout(600)
        print("phase now", await pg.evaluate("SnowApp.debug.G.phase"))
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(300)
        print("rest menu:", (await pg.inner_text('#qBtns')).replace('\n',' / '))
        await pg.click('#quick [data-cmd="skip"]'); await pg.wait_for_timeout(300)
        print("after rest -> phase", await pg.evaluate("SnowApp.debug.G.phase"))
        # knob without frame
        await pg.evaluate("SnowApp.command('stop')")
        await pg.mouse.move(cx,cy); await pg.wait_for_timeout(450); await pg.mouse.move(cx+3,cy); await pg.wait_for_timeout(100)
        await pg.screenshot(path="knob2.png", clip={"x":tb['x']-60,"y":tb['y']-40,"width":tb['w']+120,"height":tb['h']+60})
        # not-on-top: drag tree under the Safari window and check occlusion + clicks pass through
        await pg.evaluate("SnowApp.command('set','onTop:false')"); await pg.wait_for_timeout(200)
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.move(560, 520, steps=10); await pg.mouse.up(); await pg.wait_for_timeout(400)
        tb2 = await pg.evaluate("SnowApp.debug.tree.box")
        w2 = await pg.evaluate("(()=>{const b=document.getElementById('w2').getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]})()")
        print("tree", {k:round(v) for k,v in tb2.items()}, "safari", [round(v) for v in w2])
        # point inside both tree and Safari window: should hit Safari (not canvas)
        px, py = tb2['x']+tb2['w']/2, min(w2[3]-10, tb2['y']+tb2['h']*.4)
        await pg.mouse.move(px,py); await pg.wait_for_timeout(100)
        hit = await pg.evaluate(f"document.elementFromPoint({px},{py}).closest('.win') ? 'window' : document.elementFromPoint({px},{py}).id")
        print("click over covered part goes to:", hit)
        await pg.screenshot(path="ontop_off.png")
        print("errors", errs); await b.close()
asyncio.run(main())
