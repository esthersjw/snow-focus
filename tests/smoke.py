"""Snow Focus 冒烟测试：构建好的 app/dist/index.html 在浏览器里跑一遍关键流程，任何一项不对就失败。
用法：  cd app && npm run build && cd .. && python3 tests/smoke.py
依赖：  pip install playwright && python3 -m playwright install chromium
"""
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = os.environ.get('SNOW_URL', (ROOT / 'app/dist/index.html').as_uri())
FAILS = []
def check(ok, what):
    print(('  ✓ ' if ok else '  ✗ ') + what)
    if not ok: FAILS.append(what)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1190, 'height': 773})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(300)
        await pg.evaluate("localStorage.clear(); localStorage.setItem('sf_welcomed','true')")
        await pg.reload(); await pg.wait_for_timeout(900)

        print('启动')
        check(await pg.evaluate('typeof SnowApp === "object"'), '画面引擎已启动（SnowApp 存在）')
        check(await pg.is_visible('#panel'), '演示模式默认打开控制面板')
        check(await pg.evaluate('SnowApp.debug.snowmen.length') == 0, '默认没有雪人')
        tb0 = await pg.evaluate('SnowApp.debug.tree.box')
        check(tb0 is not None and tb0['x'] + tb0['w'] > 1190 * .9, '蝴蝶结树默认在右下角边上')

        print('专注和积雪')
        await pg.evaluate("SnowApp.command('panel','close'); SnowApp.command('try','nearfull')")
        await pg.wait_for_timeout(2500)
        depth = await pg.evaluate("(()=>{let s=0,c=0;for(const e of SnowApp.debug.wins.values()){const S=e.s;for(let i=0;i<S.n;i++)if(S.vis[i]&&S.hold[i]>.6){s+=S.hh[i];c++}}return s/Math.max(1,c)})()")
        check(depth > 8, f'「快积满」后窗口上有厚厚的雪（平均 {depth:.1f}px）')
        await pg.evaluate("SnowApp.command('stop')"); await pg.wait_for_timeout(300)

        print('圣诞树')
        tb = await pg.evaluate('SnowApp.debug.tree.box')
        check(tb is not None, '圣诞树已画出来')
        cx, cy = tb['x'] + tb['w'] / 2, tb['y'] + tb['h'] * .55
        await pg.mouse.click(cx, cy); await pg.wait_for_timeout(300)
        check(await pg.is_visible('#panel'), '点树直接打开控制面板')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(600, 380, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('sf_settings2'))")
        check(st.get('treeY') is not None and abs(st['treeX'] - .5) < .1, '树能拖到桌面中间')

        print('雪地贺卡')
        await pg.evaluate("SnowApp.command('try','write')"); await pg.wait_for_timeout(4500)
        await pg.mouse.move(300, 420); await pg.mouse.down()
        for i in range(15): await pg.mouse.move(300 + i * 14, 420 + (i % 4) * 8)
        await pg.mouse.up(); await pg.wait_for_timeout(200)
        await pg.click('[data-wr="card"]'); await pg.wait_for_timeout(600)
        r = await pg.evaluate("(()=>{const b=document.getElementById('postcard').getBoundingClientRect(),d=document.getElementById('dock').getBoundingClientRect();return {bottom:b.bottom,top:b.top,dock:d.top}})()")
        check(await pg.is_visible('#postcard'), '贺卡窗口打开')
        check(r['bottom'] <= r['dock'] and r['top'] >= 26, '贺卡窗口在菜单栏和 Dock 之间，没被挡住')
        await pg.click('[data-pc="close"]'); await pg.evaluate("SnowApp.command('skip')"); await pg.wait_for_timeout(300)

        print('声音')
        await pg.evaluate("SnowApp.command('set','preset:std'); SnowApp.command('start')"); await pg.wait_for_timeout(3500)
        fl = await pg.evaluate("(()=>{const f=SnowApp.debug.flakes;return {n:f.length,big:f.filter(x=>x.size>3.3).length}})()")
        check(fl['n'] < 120, f'刚开始专注时雪只飘几片，慢慢下密（3 秒时 {fl["n"]} 片）')
        check(fl['big'] == 0, '雪粒都是小颗的')
        snd = await pg.evaluate("(()=>{const c=SnowApp.debug.chans[0];const a=c.els[c.cur];return a?{p:!a.paused,v:a.volume,src:a.src}:null})()")
        check(bool(snd and snd['p'] and snd['v'] > .2 and 'snow_' in snd['src']), '专注时下雪声慢慢响起来')
        await pg.evaluate("SnowApp.command('pause')"); await pg.wait_for_timeout(3500)
        quiet = await pg.evaluate("SnowApp.debug.chans.every(c=>c.lv===0)")
        check(quiet, '暂停后声音慢慢停下')

        print('控制面板')
        await pg.evaluate("SnowApp.command('panel','open')"); await pg.wait_for_timeout(300)
        await pg.click('#panel .gear'); await pg.wait_for_timeout(1000)
        check(await pg.evaluate("document.getElementById('panel').classList.contains('flipped')") and await pg.is_visible('.rc[data-val="custom"]'), '点齿轮翻到背面，能看到时长设置')
        await pg.click('.rc[data-val="custom"]'); await pg.click('[data-step="0:1"]'); await pg.wait_for_timeout(200)
        cu = await pg.evaluate("JSON.parse(localStorage.getItem('sf_settings2'))")
        check(cu['preset'] == 'custom' and cu['custom'][0] == 30, f"自己定：专注 + 一下变成 {cu['custom'][0]} 分钟")
        await pg.click('#panel .done'); await pg.wait_for_timeout(1000)
        await pg.click('[data-chip="col"]'); await pg.wait_for_timeout(400); await pg.click('[data-wish="open"]'); await pg.wait_for_timeout(300)
        check(await pg.evaluate("document.querySelectorAll('#wishList .wi').length") == 10, '冬日清单打开，有 10 项')

        print('其他')
        check(len(errs) == 0, '整个过程没有脚本报错' + (f'：{errs[:2]}' if errs else ''))
        await b.close()
    print('\n全部通过 ✓' if not FAILS else f'\n有 {len(FAILS)} 项没通过 ✗')
    sys.exit(1 if FAILS else 0)

asyncio.run(main())
