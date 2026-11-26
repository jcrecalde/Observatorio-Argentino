import os
from pathlib import Path

from dotenv import load_dotenv

archivo_env = Path(__file__).resolve().with_name(".env")
load_dotenv(archivo_env)

DATABASE_URL = os.environ["DATABASE_URL"]