#!/usr/bin/env python3
"""
Script de instalação rápida - MercadoLibre Dashboard
"""

import subprocess
import sys
import os
from pathlib import Path

BASE_DIR = Path(__file__).parent.resolve()

def main():
    print("🚀 Instalando MercadoLibre Dashboard...")
    
    # Backend
    print("\n📦 Instalando dependências do backend...")
    os.chdir(BASE_DIR / "backend")
    subprocess.run([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"], check=True)
    
    # Frontend
    print("\n📦 Instalando dependências do frontend...")
    os.chdir(BASE_DIR / "frontend")
    
    try:
        subprocess.run(["yarn", "install"], check=True)
    except FileNotFoundError:
        subprocess.run(["npm", "install"], check=True)
    
    print("\n✅ Instalação concluída!")
    print("\n📝 Próximos passos:")
    print("1. Edite backend/.env e adicione seu token do MercadoLibre")
    print("2. Execute: python run_local.py")
    print("   Ou execute separadamente:")
    print("   - Backend: cd backend && python -m uvicorn server:app --reload --port 8001")
    print("   - Frontend: cd frontend && yarn start")

if __name__ == "__main__":
    main()
