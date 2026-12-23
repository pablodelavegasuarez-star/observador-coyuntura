"""Run the whole experiment and print the results as Markdown.

From backend/:
uv run --isolated --locked --group experiments python experiments/benchmark.py
"""

import io
import platform
import statistics
import subprocess
import sys
from importlib.metadata import version

IMPORT_REPETITIONS = 5
SYNTHETIC_ROWS = 1_000_000
IMPORT_CODE = (
    "import time; start = time.perf_counter(); import pandas; "
    "print(time.perf_counter() - start)"
)


def import_seconds() -> float:
    """Time to import pandas in a new Python process."""
    output = subprocess.run(
        [sys.executable, "-c", IMPORT_CODE], capture_output=True, text=True, check=True
    )
    return float(output.stdout)


def spanish(number: float, decimals: int = 0) -> str:
    """Number with the Spanish separators: 1.234,5."""
    return f"{number:,.{decimals}f}".translate(str.maketrans(",.", ".,"))


def milliseconds(seconds: float) -> str:
    return spanish(seconds * 1000, 3)


def main() -> None:
    # Windows does not use UTF-8 when the output is redirected to a file.
    if isinstance(sys.stdout, io.TextIOWrapper):
        sys.stdout.reconfigure(encoding="utf-8")

    # Before anything in this process imports pandas: in a new environment the
    # first import also compiles its files, and that has to be seen apart.
    first_import = import_seconds()
    next_imports = statistics.median(
        import_seconds() for _ in range(IMPORT_REPETITIONS)
    )

    from measure import REPETITIONS, measure_series
    from series import SEED, synthetic_series, unemployment_series

    print(f"- Sistema: {platform.platform()}, {platform.processor()}")
    print(
        f"- Versiones: Python {platform.python_version()}, "
        f"pandas {version('pandas')}, numpy {version('numpy')}"
    )
    print(f"- Mediana de {REPETITIONS} mediciones; semilla {SEED}")
    print(f"- Importar pandas, primera vez: {milliseconds(first_import)} ms")
    print(f"- Importar pandas, siguientes: {milliseconds(next_imports)} ms")

    for name, series in (
        ("Serie real del paro", unemployment_series()),
        ("Serie sintética", synthetic_series(SYNTHETIC_ROWS)),
    ):
        result = measure_series(series)
        print(f"\n**{name} ({spanish(result.rows)} filas)**\n")
        print("| Versión | Cálculo (ms) | Conversión a `float64` (ms) | Suma (ms) |")
        print("| --- | ---: | ---: | ---: |")
        for timing in result.timings:
            conversion = timing.conversion or 0.0
            shown = "—" if timing.conversion is None else milliseconds(conversion)
            print(
                f"| {timing.version} | {milliseconds(timing.calculation)} | {shown} "
                f"| {milliseconds(timing.calculation + conversion)} |"
            )
        comparison = result.comparison
        same = "sí" if result.pandas_versions_identical else "NO"
        total = spanish(comparison.compared)
        print(f"\n- Las tres variantes de pandas dan lo mismo: {same}")
        print(
            "- Iguales a Decimal sin redondear: "
            f"{spanish(comparison.equal_unrounded)} de {total}"
        )
        print(
            "- Iguales a Decimal con un decimal: "
            f"{spanish(comparison.equal_rounded)} de {total}"
        )
        print(f"- Diferencia máxima: {comparison.largest_difference:.2E} p. p.")


if __name__ == "__main__":
    main()
