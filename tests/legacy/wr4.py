import asyncio, math
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1440,"height":900}, device_scale_factor=2)
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""); await pg.wait_for_timeout(500)
        await pg.evaluate("SnowApp.command('panel','close'); SnowApp.command('try','write')"); await pg.wait_for_timeout(4500)
        async def stroke(pts):
            await pg.mouse.move(*pts[0]); await pg.mouse.down()
            for q in pts[1:]: await pg.mouse.move(*q)
            await pg.mouse.up()
        # "Hi" + heart
        await stroke([(400,300+i*12) for i in range(25)]); await stroke([(400,450),(470,450),(520,450)]); await stroke([(520,300+i*12) for i in range(25)])
        await stroke([(620,380+i*10) for i in range(18)]); await stroke([(620,340),(622,344)])
        pts=[]
        for i in range(80):
            t = i/79*2*math.pi; x = 16*math.sin(t)**3; y = -(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))
            pts.append((900+x*9, 430+y*9))
        await stroke(pts)
        lp=[]
        for i in range(140):
            t=i/139*4*math.pi; lp.append((1050+i*1.8+40*math.cos(t)*0.5, 600+ -35*math.sin(t)))
        await stroke(lp)
        t0 = await pg.evaluate("performance.now()")
        await pg.wait_for_timeout(400); await pg.screenshot(path="w_field.png")
        await pg.screenshot(path="w_zoom.png", clip={"x":360,"y":280,"width":360,"height":240})
        ms = await pg.evaluate("(()=>{const t=performance.now(); SnowApp.debug.strokes.length; return 0})()")
        await pg.click("[data-wr=card]"); await pg.wait_for_timeout(500)
        await pg.fill("#pcName", "不二"); await pg.fill("#pcMsg", "圣诞快乐！今天专注了 25 分钟，送你一片雪 ❄"); await pg.wait_for_timeout(500)
        await pg.screenshot(path="w_card.png")
        for i in range(3):
            await pg.click(f"[data-pcs='{i}']"); await pg.wait_for_timeout(200)
            d = await pg.evaluate("document.getElementById('pcImg').src")
            import base64; open(f"card{i}.png","wb").write(base64.b64decode(d.split(',')[1]))
        print(errs or "no errors"); await b.close()
asyncio.run(main())
