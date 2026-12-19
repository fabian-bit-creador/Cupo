"""Reserva que empieza a las 23:45 en Santiago y termina al día siguiente.

Usa un reloj controlado y el recinto ficticio Nueva Lyon (35 CLP/min, sin promociones
aplicables a una hora con menos de 24 h de anticipación). Verifica la etiqueta de salida,
la fecha de llegada en gestión y en el CSV, que la estimación no entre en la caja simulada
y que el cupo se libere exactamente al terminar el plazo.
"""

from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from shutil import which
import csv, os

# Los instantes llevan su desfase explícito para no depender de la base de zonas de Python.
SCENARIOS = [
    {
        "name": "noche de verano",
        "now": "2027-01-14T21:00:00-03:00",
        "day": "2027-01-14",
        "next_day": "2027-01-15",
        "end": "00:45",
    },
    {
        # Chile adelanta el reloj al terminar el sábado: de 00:00 a 00:59 no existe.
        "name": "inicio del horario de verano",
        "now": "2027-09-04T21:00:00-04:00",
        "day": "2027-09-04",
        "next_day": "2027-09-05",
        "end": "01:45",
    },
]
PRICE = 35 * 60
PRICE_LABEL = "$2.100"
MINUTE = 60_000

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=which("chromium"), args=["--no-sandbox"])
    for case in SCENARIOS:
        print("Reserva nocturna ·", case["name"])
        errors = []
        page = browser.new_page(
            viewport={"width": 1366, "height": 768},
            timezone_id="America/Santiago",
            reduced_motion="reduce",
            accept_downloads=True,
        )
        page.set_default_timeout(4500)
        page.on("pageerror", lambda e: (errors.append(e), print(e)))
        page.clock.install(time=case["now"])
        page.goto(os.environ.get("BASE_URL", "http://127.0.0.1:3000/"))

        def click(k, v=None):
            q = f'[data-do="{k}"]' + (f'[data-val="{v}"]' if v is not None else "")
            scope = "dialog " if page.locator("dialog").is_visible() else ""
            page.locator(scope + q).filter(visible=True).first.click()

        def has(selector, text):
            expect(page.locator(selector)).to_contain_text(text)

        def spot_state(spot):
            return page.locator(f'#map [data-do="spot"][data-val="{spot}"]')

        def open_operations(date):
            click("business")
            click("operations")
            page.fill("#opDate", date)

        def export_rows():
            with page.expect_download() as download:
                page.click("#opExport")
            path = Path(download.value.path())
            with path.open(encoding="utf-8-sig", newline="") as handle:
                return list(csv.reader(handle, delimiter=";"))

        end_label = case["end"] + " del día siguiente"
        has("#intro", "Nueva Lyon")

        # Llegada a las 23:45 del mismo día y una hora de duración.
        click("arrival")
        page.fill("[name=day]", case["day"])
        page.fill("[name=hour]", "23:45")
        page.locator("#timing button").click()
        has("#summary", "23:45")
        click("reserve")
        page.select_option("#stay", "60")
        has("#receipt", PRICE_LABEL)
        page.locator("#booking .primary").click()
        has("dialog", "Reserva simulada")
        has("dialog", "23:45 – " + end_label)
        spot, level = page.evaluate("[bookings[0].spot, bookings[0].floor]")
        assert page.evaluate("bookings[0].end - bookings[0].start") == 60 * MINUTE
        click("close")
        expect(spot_state(spot)).to_have_attribute("aria-label", spot + " · Reservado")

        click("mine")
        has("dialog", "23:45 – " + end_label)
        has("dialog", "Total estimado " + PRICE_LABEL)
        click("close")

        # Gestión agrupa por fecha de llegada; la estimación no entra a caja.
        open_operations(case["day"])
        has(".movement", "23:45 – " + end_label)
        has(".movement", "Programada")
        has(".movement", PRICE_LABEL + " est.")
        has("#opBody .kpi:nth-child(3)", PRICE_LABEL)
        has("#opBody .kpi:nth-child(4)", "$0")
        header, *rows = export_rows()
        assert len(rows) == 1, rows
        row = dict(zip(header, rows[0]))
        assert row["Llegada"] == case["day"], row
        assert row["Hora"] == "23:45", row
        assert row["Fin previsto"] == case["next_day"] + " " + case["end"], row
        assert row["Estado"] == "Programada", row
        assert row["Salida registrada"] == "", row
        assert row["Estimado CLP"] == str(PRICE), row
        assert row["Caja simulada CLP"] == "", row
        assert "ABCD12" not in ";".join(rows[0])
        page.fill("#opDate", case["next_day"])
        has("#opBody", "No hay reservas locales")
        assert page.locator("#opExport").is_disabled()
        click("close")

        # Un minuto antes del fin el cupo sigue reservado; al terminar se libera solo.
        page.clock.fast_forward(page.evaluate("bookings[0].end - Date.now()") - MINUTE)
        has("#summary", "Ahora")
        expect(spot_state(spot)).to_have_attribute("aria-label", spot + " · Reservado")
        expect(page.locator("#counter")).to_have_text("1")
        page.clock.fast_forward(MINUTE)
        expect(spot_state(spot)).to_have_attribute("aria-label", spot + " · Libre")
        expect(page.locator("#counter")).to_have_text("")
        assert page.evaluate("bookings.length") == 0
        assert page.evaluate(
            f"getSpaces(v, {level}, Date.now(), 1).spaces.find(s => s.id === '{spot}').free"
        )

        # Tras el plazo sigue siendo una estimación del día de llegada, nunca caja.
        open_operations(case["day"])
        has(".movement", "Plazo cumplido")
        has(".movement", PRICE_LABEL + " est.")
        has("#opBody .kpi:nth-child(3)", PRICE_LABEL)
        has("#opBody .kpi:nth-child(4)", "$0")
        header, *rows = export_rows()
        row = dict(zip(header, rows[0]))
        assert row["Llegada"] == case["day"], row
        assert row["Estado"] == "Plazo cumplido", row
        assert row["Estimado CLP"] == str(PRICE), row
        assert row["Caja simulada CLP"] == "", row
        click("close")

        assert not errors, errors
        print("OK ·", case["name"])
        page.close()
    browser.close()
