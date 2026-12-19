from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from shutil import which
import csv, os

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=which("chromium"), args=["--no-sandbox"])
    for w, h in [(1366, 768), (390, 844), (320, 600)]:
        errors = []
        page = b.new_page(
            viewport={"width": w, "height": h},
            timezone_id="America/Santiago",
            reduced_motion="reduce",
        )
        page.set_default_timeout(4500)
        page.on("pageerror", lambda e: (errors.append(e), print(e)))
        if os.getenv("FILE"):
            page.route(
                "http://localhost/**",
                lambda route: route.fulfill(path=Path("entregar/Cupo.html")),
            )
            page.goto("http://localhost/Cupo.html")
        else:
            page.goto(os.environ.get("BASE_URL", "http://127.0.0.1:3000/"))

        def click(k, v=None):
            q = f'[data-do="{k}"]' + (f'[data-val="{v}"]' if v is not None else "")
            page.locator(
                ("dialog " if page.locator("dialog").is_visible() else "") + q
            ).filter(visible=True).first.click()

        def menu(k):
            if w < 950:
                click("menu")
            click(k)

        def has(selector, s):
            expect(page.locator(selector)).to_contain_text(s)

        print("Tests", w)
        has("#availability", "11 cupos")
        click("favorite")
        page.reload()
        menu("favorites")
        has("dialog", "Nueva Lyon")
        click("close")
        click("favorite")
        click("list")
        click("spot", "A02")
        has("#summary", "A02")
        click("list")
        click("expand")
        click("expand")
        click("floor")
        click("level", 2)
        has("#summary", "Piso -2")
        click("floor")
        click("level", 1)
        click("spot", "B07")
        click("reserve")
        has("#receipt", "Pago al salir")
        page.locator("#booking .primary").click()
        has("dialog", "Reserva simulada")
        assert page.locator('a[href*="waze.com/ul"]').count() == 1
        click("mine")
        has("dialog", "ABCD12")
        click("leave")
        click("finish")
        menu("business")
        click("operations")
        has("#opBody", "Salida registrada")
        assert page.locator(".movement").count() == 1
        assert "ABCD12" not in page.evaluate("JSON.stringify(ledger)")
        with page.expect_download() as export:
            page.click("#opExport")
        content = Path(export.value.path()).read_text(encoding="utf-8-sig")
        assert "ABCD12" not in content and "Salida registrada" in content
        assert page.evaluate(
            "document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth"
        )
        click("close")
        has("#availability", "11 cupos")
        click("explore")
        page.fill("#search", "Voy al Estadio Nacional mañana a las 20:00")
        click("acceptTime")
        has(".mapOptions", "20:00")
        page.locator("#city").click(position={"x": 35, "y": 120})
        has("#resultCount", "Distancia en línea recta")
        page.fill("#search", "Estadio Nacional")
        assert page.locator(".placeCard").count() == 2
        page.check("#showRates")
        has("#matches", "/min")
        click("quick", "San Bernardo")
        click("mapTime")
        tomorrow = page.evaluate("dayString(Date.now()+DAY*2)")
        page.fill("[name=day]", tomorrow)
        page.locator("#timing button").click()
        has("#matches", "20% dcto. aplicado")
        click("fast", "san-bernardo")
        has("#booking", "Reserva anticipada")
        page.select_option("#stay", "60")
        has("#receipt", "$960")
        page.locator("#booking .primary").click()
        has("dialog", "Reserva simulada")
        col = page.evaluate("bookings[0].spot")
        click("close")
        click("arrival")
        page.locator(".choices button").first.click()
        assert page.evaluate("getSpaces().spaces.find(s=>s.id===bookings[0].spot).free")
        menu("business")
        click("operations")
        page.fill("#opDate", tomorrow)
        has("#opBody", "Programada")
        has("#opBody", "$960")
        click("close")
        menu("business")
        click("manage")
        assert page.locator(f'[data-do="toggle"][data-val="{col}"]').is_disabled()
        click("close")
        menu("mine")
        click("cancel")
        click("remove")
        menu("business")
        click("operations")
        page.fill("#opDate", tomorrow)
        has("#opBody", "Cancelada")
        assert "$960" not in page.locator("#opBody").inner_text()
        click("close")
        click("home")
        has("#intro", "Nueva Lyon")
        menu("business")
        click("report")
        page.select_option("#reportDays", "365")
        has("#figures", "Promedio diario")
        page.select_option("#reportSite", "monumental")
        page.select_option("#reportDays", "7")
        with page.expect_download() as d:
            click("download")
        dl = d.value
        items = list(csv.reader(open(dl.path(), encoding="utf-8-sig"), delimiter=";"))
        assert len(items) == 8 and all(
            sum(map(int, row[3:])) == int(row[2]) for row in items[1:]
        )
        click("suggest")
        has("dialog", "Parking Macul Sur")
        for key, val in dict(
            advance=10, low=30, limit=100, **{"from": 0}, until=24
        ).items():
            page.fill(f"input[name={key}]", str(val))
        page.locator("#rules .primary").click()
        has("#intro", "Macul Sur")
        has("#summary", "30% aplicado")
        click("duration")
        click("time", 120)
        has("#summary", "$2.184")
        page.reload()
        has("#summary", "30% aplicado")
        click("reserve")
        click("replan")
        page.locator(".choices button").last.click()
        has("#receipt", "Baja demanda")
        click("close")
        click("explore")
        click("quick", "Puente Alto")
        click("venue", "puente-alto")
        has("#intro", "Concha y Toro")
        menu("business")
        click("edit")
        page.fill("[name=title]", "Prueba <b>UNO</b>")
        page.locator("#edit .primary").click()
        has("#intro", "Prueba <b>UNO</b>")
        menu("business")
        click("manage")
        page.locator("[data-do=toggle]").first.click()
        click("close")
        has("#availability", "10 cupos")
        assert not errors, errors
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print("OK", w)
        page.close()
