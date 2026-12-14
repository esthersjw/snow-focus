import asyncio, json
from playwright.async_api import async_playwright
U="" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1190,"height":773})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(U); await pg.wait_for_timeout(700)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(700)
        dock = await pg.evaluate("document.getElementById('dock').getBoundingClientRect().top")
        print("dock top", dock)
        # write a stroke & open card
        await pg.evaluate("SnowApp.command('try','write')"); await pg.wait_for_timeout(4500)
        await pg.mouse.move(300,400); await pg.mouse.down()
        for i in range(20): await pg.mouse.move(300+i*15, 400+(i%5)*8)
        await pg.mouse.up(); await pg.wait_for_timeout(200)
        await pg.click('[data-wr="card"]'); await pg.wait_for_timeout(600)
        r = await pg.evaluate("(()=>{const b=document.getElementById('postcard').getBoundingClientRect(); const s=document.getElementById('pcStage').getBoundingClientRect(); const sv=document.querySelector('[data-pc=save]').getBoundingClientRect(); return {card:[b.left,b.top,b.right,b.bottom], stage:[s.width,s.height], save:[sv.left,sv.bottom], panel: !document.getElementById('panel').classList.contains('hidden')}})()")
        print("card", r, "fits above dock:", r['card'][3] <= dock and r['save'][1] <= dock)
        await pg.screenshot(path="/home/claude/test/pc_default.png")
        # resize via grip smaller
        g = await pg.evaluate("(()=>{const b=document.querySelector('#postcard .grip').getBoundingClientRect(); return [b.left+9,b.top+9]})()")
        await pg.mouse.move(*g); await pg.mouse.down(); await pg.mouse.move(g[0]-420, g[1]-120, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
        r2 = await pg.evaluate("(()=>{const e=document.getElementById('postcard');const b=e.getBoundingClientRect(); const s=document.getElementById('pcStage').getBoundingClientRect(); return {card:[Math.round(b.width),Math.round(b.height)], narrow:e.classList.contains('narrow'), stage:[Math.round(s.width),Math.round(s.height)], scrollH:e.querySelector('.pcRight').scrollHeight}})()")
        print("after resize", r2)
        await pg.screenshot(path="/home/claude/test/pc_small.png")
        # move by header
        h = await pg.evaluate("(()=>{const b=document.querySelector('#postcard .whead .t').getBoundingClientRect(); return [b.left+20,b.top+8]})()")
        await pg.mouse.move(*h); await pg.mouse.down(); await pg.mouse.move(h[0]+2000, h[1]+2000, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(200)
        r3 = await pg.evaluate("(()=>{const b=document.getElementById('postcard').getBoundingClientRect(); return [b.left,b.top,b.right,b.bottom]})()")
        print("dragged far -> clamped", [round(v) for v in r3], "inside:", r3[2] <= 1190 and r3[3] <= dock)
        # reopen remembers
        await pg.click('[data-pc="close"]'); await pg.wait_for_timeout(200); await pg.click('[data-wr="card"]'); await pg.wait_for_timeout(300)
        r4 = await pg.evaluate("(()=>{const b=document.getElementById('postcard').getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width)]})()")
        print("reopen", r4)
        await pg.click('[data-pc="close"]'); await pg.evaluate("SnowApp.command('skip')"); await pg.wait_for_timeout(300)
        # tree: drag into the middle of the desktop
        await pg.evaluate("SnowApp.command('panel','close')")
        tb = await pg.evaluate("SnowApp.debug.tree.box")
        print("tree box", {k:round(v) for k,v in tb.items()})
        cx, cy = tb['x']+tb['w']/2, tb['y']+tb['h']*.6
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.move(600, 380, steps=10); await pg.mouse.up(); await pg.wait_for_timeout(300)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('sf_settings2'))")
        print("tree after drag", round(st['treeX'],3), st['treeY'])
        # hover tree, knob, drag knob outwards
        tb = await pg.evaluate("SnowApp.debug.tree.box")
        await pg.mouse.move(tb['x']+tb['w']/2, tb['y']+tb['h']/2); await pg.wait_for_timeout(450); await pg.mouse.move(tb['x']+tb['w']/2+3, tb['y']+tb['h']/2)
        kx, ky = tb['x']+tb['w'], tb['y']
        await pg.mouse.move(kx,ky); await pg.wait_for_timeout(100)
        await pg.screenshot(path="/home/claude/test/tree_knob.png")
        await pg.mouse.down(); await pg.mouse.move(kx+60, ky-60, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('sf_settings2'))")
        print("tree scale after knob", st['treeS'])
        # wheel shrink
        tb = await pg.evaluate("SnowApp.debug.tree.box")
        await pg.mouse.move(tb['x']+tb['w']/2, tb['y']+tb['h']/2)
        for i in range(5): await pg.mouse.wheel(0, 60)
        await pg.wait_for_timeout(600)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('sf_settings2'))")
        print("tree scale after wheel", st['treeS'])
        await pg.screenshot(path="/home/claude/test/tree_moved.png")
        # snowman scale via slider
        await pg.evaluate("SnowApp.command('try','snowman')")
        await pg.wait_for_timeout(1200)
        await pg.evaluate("(()=>{const e=document.getElementById('smSize'); e.value=180; e.dispatchEvent(new Event('input'))})()"); await pg.wait_for_timeout(600)
        sms = await pg.evaluate("JSON.parse(localStorage.getItem('sf_snowmen2'))")
        print("snowman scales", [o.get('s') for o in sms])
        smr = await pg.evaluate("(()=>{const b=document.getElementById('smCard').getBoundingClientRect(); return [b.top,b.bottom]})()")
        print("smCard within safe", smr, smr[1] <= dock)
        await pg.screenshot(path="/home/claude/test/sm_big.png")
        # panel geometry, album, gallery within safe area
        await pg.evaluate("SnowApp.command('skip')"); await pg.evaluate("SnowApp.command('panel','open')"); await pg.wait_for_timeout(200)
        pr = await pg.evaluate("(()=>{const b=document.getElementById('panel').getBoundingClientRect(); return [b.top,b.bottom]})()")
        await pg.evaluate("SnowApp.command('album')"); await pg.wait_for_timeout(300)
        ar = await pg.evaluate("(()=>{const b=document.getElementById('album').getBoundingClientRect(); return [b.top,b.bottom]})()")
        await pg.screenshot(path="/home/claude/test/album.png")
        print("panel", pr, "album", ar, "dock", dock)
        print("errors", errs)
        await b.close()
asyncio.run(main())
