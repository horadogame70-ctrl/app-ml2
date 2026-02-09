#!/usr/bin/env python3
"""
MercadoLibre Brazil Dashboard - Script de Execução Local
=========================================================

Este script configura e executa o dashboard do MercadoLibre localmente.

Uso:
    python run_local.py [--setup] [--backend-only] [--frontend-only]

Opções:
    --setup         Instala todas as dependências necessárias
    --backend-only  Executa apenas o backend (API)
    --frontend-only Executa apenas o frontend (React)
    --port-backend  Porta do backend (padrão: 8001)
    --port-frontend Porta do frontend (padrão: 3000)
"""

import os
import sys
import subprocess
import argparse
import signal
import time
from pathlib import Path

# Diretório base do projeto
BASE_DIR = Path(__file__).parent.resolve()
BACKEND_DIR = BASE_DIR / "backend"
FRONTEND_DIR = BASE_DIR / "frontend"

# Cores para output
class Colors:
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    BLUE = '\033[94m'
    END = '\033[0m'
    BOLD = '\033[1m'

def print_banner():
    print(f"""
{Colors.BLUE}{Colors.BOLD}
╔══════════════════════════════════════════════════════════════╗
║         MercadoLibre Brazil Dashboard - Local Runner         ║
╚══════════════════════════════════════════════════════════════╝
{Colors.END}
    """)

def print_status(message, status="info"):
    colors = {
        "info": Colors.BLUE,
        "success": Colors.GREEN,
        "warning": Colors.YELLOW,
        "error": Colors.RED
    }
    color = colors.get(status, Colors.BLUE)
    print(f"{color}[{status.upper()}]{Colors.END} {message}")

def check_python_version():
    """Verifica se a versão do Python é compatível"""
    if sys.version_info < (3, 8):
        print_status("Python 3.8+ é necessário!", "error")
        sys.exit(1)
    print_status(f"Python {sys.version_info.major}.{sys.version_info.minor} detectado", "success")

def check_node_installed():
    """Verifica se Node.js está instalado"""
    try:
        result = subprocess.run(["node", "--version"], capture_output=True, text=True)
        version = result.stdout.strip()
        print_status(f"Node.js {version} detectado", "success")
        return True
    except FileNotFoundError:
        print_status("Node.js não encontrado! Instale em: https://nodejs.org/", "error")
        return False

def check_mongodb():
    """Verifica se MongoDB está rodando"""
    try:
        import pymongo
        client = pymongo.MongoClient("mongodb://localhost:27017", serverSelectionTimeoutMS=2000)
        client.server_info()
        print_status("MongoDB está rodando", "success")
        return True
    except Exception as e:
        print_status(f"MongoDB não está acessível: {e}", "warning")
        print_status("O app pode funcionar sem MongoDB para dados do MercadoLibre", "info")
        return False

def setup_backend():
    """Instala dependências do backend"""
    print_status("Instalando dependências do backend...", "info")
    
    os.chdir(BACKEND_DIR)
    
    # Criar ambiente virtual se não existir
    venv_dir = BACKEND_DIR / "venv"
    if not venv_dir.exists():
        print_status("Criando ambiente virtual...", "info")
        subprocess.run([sys.executable, "-m", "venv", "venv"], check=True)
    
    # Determinar o pip do ambiente virtual
    if os.name == 'nt':  # Windows
        pip_path = venv_dir / "Scripts" / "pip"
        python_path = venv_dir / "Scripts" / "python"
    else:  # Linux/Mac
        pip_path = venv_dir / "bin" / "pip"
        python_path = venv_dir / "bin" / "python"
    
    # Instalar dependências
    subprocess.run([str(pip_path), "install", "-r", "requirements.txt"], check=True)
    
    print_status("Dependências do backend instaladas!", "success")
    return str(python_path)

def setup_frontend():
    """Instala dependências do frontend"""
    print_status("Instalando dependências do frontend...", "info")
    
    os.chdir(FRONTEND_DIR)
    
    # Usar yarn ou npm
    try:
        subprocess.run(["yarn", "--version"], capture_output=True, check=True)
        subprocess.run(["yarn", "install"], check=True)
    except (FileNotFoundError, subprocess.CalledProcessError):
        subprocess.run(["npm", "install"], check=True)
    
    print_status("Dependências do frontend instaladas!", "success")

def create_env_files():
    """Cria arquivos .env se não existirem"""
    
    # Backend .env
    backend_env = BACKEND_DIR / ".env"
    if not backend_env.exists():
        print_status("Criando backend/.env...", "info")
        env_content = '''# Configuração do MercadoLibre Dashboard

# MongoDB (opcional - app funciona sem para dados do ML)
MONGO_URL="mongodb://localhost:27017"
DB_NAME="mercadolibre_dashboard"

# CORS
CORS_ORIGINS="*"

# MercadoLibre API - SUBSTITUA COM SEU TOKEN!
# Obtenha em: https://developers.mercadolibre.com.br/
MERCADOLIBRE_ACCESS_TOKEN="SEU_TOKEN_AQUI"
MERCADOLIBRE_SITE_ID="MLB"
MERCADOLIBRE_BASE_URL="https://api.mercadolibre.com"
'''
        backend_env.write_text(env_content)
        print_status("Arquivo backend/.env criado! EDITE com seu token do MercadoLibre!", "warning")
    
    # Frontend .env
    frontend_env = FRONTEND_DIR / ".env"
    if not frontend_env.exists():
        print_status("Criando frontend/.env...", "info")
        env_content = '''# URL do Backend
REACT_APP_BACKEND_URL=http://localhost:8001
'''
        frontend_env.write_text(env_content)
        print_status("Arquivo frontend/.env criado!", "success")

def run_backend(python_path=None, port=8001):
    """Executa o servidor backend"""
    print_status(f"Iniciando backend na porta {port}...", "info")
    
    os.chdir(BACKEND_DIR)
    
    if python_path is None:
        venv_dir = BACKEND_DIR / "venv"
        if os.name == 'nt':
            python_path = str(venv_dir / "Scripts" / "python")
        else:
            python_path = str(venv_dir / "bin" / "python")
    
    # Verificar se venv existe
    if not Path(python_path).exists():
        python_path = sys.executable
    
    env = os.environ.copy()
    env["PORT"] = str(port)
    
    return subprocess.Popen(
        [python_path, "-m", "uvicorn", "server:app", "--host", "0.0.0.0", "--port", str(port), "--reload"],
        env=env,
        cwd=BACKEND_DIR
    )

def run_frontend(port=3000):
    """Executa o servidor frontend"""
    print_status(f"Iniciando frontend na porta {port}...", "info")
    
    os.chdir(FRONTEND_DIR)
    
    env = os.environ.copy()
    env["PORT"] = str(port)
    env["BROWSER"] = "none"  # Não abrir navegador automaticamente
    
    try:
        subprocess.run(["yarn", "--version"], capture_output=True, check=True)
        return subprocess.Popen(["yarn", "start"], env=env, cwd=FRONTEND_DIR)
    except (FileNotFoundError, subprocess.CalledProcessError):
        return subprocess.Popen(["npm", "start"], env=env, cwd=FRONTEND_DIR)

def main():
    parser = argparse.ArgumentParser(description="MercadoLibre Dashboard - Local Runner")
    parser.add_argument("--setup", action="store_true", help="Instalar dependências")
    parser.add_argument("--backend-only", action="store_true", help="Executar apenas backend")
    parser.add_argument("--frontend-only", action="store_true", help="Executar apenas frontend")
    parser.add_argument("--port-backend", type=int, default=8001, help="Porta do backend")
    parser.add_argument("--port-frontend", type=int, default=3000, help="Porta do frontend")
    
    args = parser.parse_args()
    
    print_banner()
    
    # Verificações iniciais
    check_python_version()
    
    if not args.backend_only:
        if not check_node_installed():
            sys.exit(1)
    
    check_mongodb()
    
    # Criar arquivos .env
    create_env_files()
    
    # Setup se solicitado
    python_path = None
    if args.setup:
        print_status("Iniciando setup completo...", "info")
        python_path = setup_backend()
        if not args.backend_only:
            setup_frontend()
        print_status("Setup completo!", "success")
    
    # Verificar se token foi configurado
    backend_env = BACKEND_DIR / ".env"
    if backend_env.exists():
        content = backend_env.read_text()
        if "SEU_TOKEN_AQUI" in content:
            print_status("ATENÇÃO: Configure seu token do MercadoLibre em backend/.env", "warning")
            print_status("Obtenha em: https://developers.mercadolibre.com.br/", "info")
    
    processes = []
    
    def cleanup(signum=None, frame=None):
        print_status("\nEncerrando serviços...", "info")
        for p in processes:
            try:
                p.terminate()
                p.wait(timeout=5)
            except:
                p.kill()
        sys.exit(0)
    
    signal.signal(signal.SIGINT, cleanup)
    signal.signal(signal.SIGTERM, cleanup)
    
    try:
        # Iniciar serviços
        if not args.frontend_only:
            backend_process = run_backend(python_path, args.port_backend)
            processes.append(backend_process)
            time.sleep(3)
        
        if not args.backend_only:
            frontend_process = run_frontend(args.port_frontend)
            processes.append(frontend_process)
        
        print_status("=" * 50, "info")
        print_status("Serviços iniciados!", "success")
        print_status(f"Backend:  http://localhost:{args.port_backend}", "info")
        print_status(f"Frontend: http://localhost:{args.port_frontend}", "info")
        print_status(f"API Docs: http://localhost:{args.port_backend}/docs", "info")
        print_status("=" * 50, "info")
        print_status("Pressione Ctrl+C para encerrar", "info")
        
        # Aguardar processos
        while True:
            for p in processes:
                if p.poll() is not None:
                    print_status(f"Processo encerrado com código {p.returncode}", "warning")
            time.sleep(1)
            
    except KeyboardInterrupt:
        cleanup()
    except Exception as e:
        print_status(f"Erro: {e}", "error")
        cleanup()

if __name__ == "__main__":
    main()
