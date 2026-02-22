import subprocess
import tempfile
import os

def run_code(code: str):
    with tempfile.NamedTemporaryFile(delete=False, suffix=".py") as f:
        f.write(code.encode())
        filename = f.name

    try:
        result = subprocess.run(
            ["python", filename],
            capture_output=True,
            text=True,
            timeout=5
        )

        return {
            "output": result.stdout,
            "runtime_error": result.stderr
        }

    except subprocess.TimeoutExpired:
        return {
            "output": "",
            "runtime_error": "Execution timed out (possible infinite loop)"
        }

    finally:
        os.remove(filename)