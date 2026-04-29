#!/usr/bin/env python3
"""
Development startup script for the Sales Dashboard project.
This script starts both the FastAPI backend and provides instructions for the frontend.
"""

import subprocess
import sys
import time
import os
import requests
from pathlib import Path

def check_python_requirements():
    """Check if required Python packages are installed."""
    try:
        import fastapi
        import uvicorn
        import pandas
        import pyodbc
        print("✅ All Python requirements are installed")
        return True
    except ImportError as e:
        print(f"❌ Missing Python package: {e}")
        print("Please run: pip install -r api/requirements.txt")
        return False

def check_api_health():
    """Check if the API is responding."""
    try:
        response = requests.get("http://localhost:8000/", timeout=5)
        if response.status_code == 200:
            print("✅ API is running and healthy")
            return True
    except requests.exceptions.RequestException:
        pass
    
    print("❌ API is not responding")
    return False

def start_backend():
    """Start the FastAPI backend server."""
    api_dir = Path("api")
    if not api_dir.exists():
        print("❌ API directory not found. Make sure you're in the project root.")
        return None
    
    print("🚀 Starting FastAPI backend server...")
    try:
        # Change to api directory and start the server
        process = subprocess.Popen(
            [sys.executable, "main.py"],
            cwd=api_dir,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        
        # Wait a moment for the server to start
        time.sleep(3)
        
        # Check if the process is still running
        if process.poll() is None:
            print("✅ Backend server started successfully")
            return process
        else:
            stdout, stderr = process.communicate()
            print(f"❌ Backend server failed to start:")
            print(f"STDOUT: {stdout.decode()}")
            print(f"STDERR: {stderr.decode()}")
            return None
            
    except Exception as e:
        print(f"❌ Error starting backend server: {e}")
        return None

def main():
    """Main startup routine."""
    print("🏗️  Sales Dashboard Development Startup")
    print("=" * 50)
    
    # Check if we're in the right directory
    if not Path("package.json").exists():
        print("❌ Please run this script from the project root directory")
        sys.exit(1)
    
    # Check Python requirements
    if not check_python_requirements():
        sys.exit(1)
    
    # Check if API is already running
    if check_api_health():
        print("✅ API is already running")
    else:
        # Start the backend
        backend_process = start_backend()
        if not backend_process:
            print("❌ Failed to start backend server")
            sys.exit(1)
        
        # Wait for API to be ready
        print("⏳ Waiting for API to be ready...")
        for i in range(10):
            time.sleep(2)
            if check_api_health():
                break
        else:
            print("❌ API failed to start properly")
            backend_process.terminate()
            sys.exit(1)
    
    print("\n🎉 Development environment is ready!")
    print("\nNext steps:")
    print("1. Open a new terminal")
    print("2. Run: npm run dev")
    print("3. Open http://localhost:8080 in your browser")
    print("\nAPI Documentation: http://localhost:8000/docs")
    print("\nPress Ctrl+C to stop the backend server")
    
    try:
        # Keep the script running to maintain the backend process
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n🛑 Shutting down...")
        if 'backend_process' in locals() and backend_process:
            backend_process.terminate()
            backend_process.wait()
        print("✅ Development environment stopped")

if __name__ == "__main__":
    main()