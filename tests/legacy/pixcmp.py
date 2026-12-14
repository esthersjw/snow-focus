import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageChops
URLS = {'old': "file:///home/claude/snowfocus/web/index.html", 'new': "" + __import__("pathlib").Path(__file__).resolve().parents[2].joinpath("app/dist/index.html").as_uri() + ""}
async def shot(p, which):
    b = await p.chromium.launch(); pg = await b.new_page(viewport={"width":1190,"height":900}, device_scale_factor=2)
    await pg.goto(URLS[which]); await pg.wait_for_timeout(300)
    await pg.evaluate("localStorage.clear(); localStorage.setItem('sf_welcomed','true')"); await pg.reload(); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("(()=>{const b=document.getElementById('panel').getBoundingClientRect();return [b.left,b.top,b.width,b.height]})()")
    await pg.screenshot(path=f"px_panel_{which}.png", clip={"x":r[0],"y":r[1],"width":r[2],"height":r[3]})
    await pg.evaluate("SnowApp.command('panel','close'); SnowApp.command('set','tree:none')"); await pg.wait_for_timeout(200)
    await pg.evaluate("SnowApp.command('try','snowman')"); await pg.wait_for_timeout(2500)
    r = await pg.evaluate("(()=>{const b=document.getElementById('smCard').getBoundingClientRect();return [b.left,b.top,b.width,b.height]})()")
    await pg.screenshot(path=f"px_sm_{which}.png", clip={"x":r[0],"y":r[1],"width":r[2],"height":r[3]})
    await b.close()
async def main():
    async with async_playwright() as p:
        for w in URLS: await shot(p, w)
    for k in ['panel','sm']:
        a=Image.open(f'px_{k}_old.png').convert('RGB'); b=Image.open(f'px_{k}_new.png').convert('RGB')
        if a.size!=b.size: print(k,'尺寸不同',a.size,b.size); continue
        d=ImageChops.difference(a,b); bbox=d.getbbox(); hist=sum(1 for px in d.getdata() if max(px)>24)
        print(k, '尺寸', a.size, '明显不同的像素', hist, '区域', bbox)
asyncio.run(main())
