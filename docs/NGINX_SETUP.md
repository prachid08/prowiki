# Nginx Reverse Proxy Setup Guide

## Prerequisites
- Nginx installed on your system
- Application running (Vite on :8080, FastAPI on :8000)
- Root/sudo access for nginx configuration

## Important host behavior
- `http://localhost:8080` is the Vite development server.
- `http://proai` is a separate nginx-served local alias.
- They are not interchangeable during Microsoft sign-in. Start and finish auth on the same host.
- If you want to test Vite dev locally, open `http://localhost:8080` and make sure `http://localhost:8080/auth/callback` is registered in Microsoft Entra.

## Installation Steps

### 1. Install Nginx (if not already installed)

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install nginx
```

**RHEL/CentOS:**
```bash
sudo yum install nginx
```

**Windows:**
Download from http://nginx.org/en/download.html

### Windows Server shared-root layout (ProAI)

- Project root: `C:\ProAI`
- Built frontend: `C:\ProAI\dist`
- Nginx install: `C:\nginx`
- PM2 shared state: `C:\PM2`
- Project nginx config source: `C:\ProAI\nginx.conf`

### 2. Configure Nginx

**Copy the configuration file:**
```bash
sudo cp nginx.conf /etc/nginx/sites-available/proai
sudo ln -s /etc/nginx/sites-available/proai /etc/nginx/sites-enabled/
```

**Or manually create the file:**
```bash
sudo nano /etc/nginx/sites-available/proai
# Paste the nginx.conf content
sudo ln -s /etc/nginx/sites-available/proai /etc/nginx/sites-enabled/
```

### 3. Test Nginx Configuration
```bash
sudo nginx -t
```

### 4. Restart Nginx
```bash
sudo systemctl restart nginx
# or
sudo service nginx restart
```

### 5. Configure Local DNS (Optional)

**Option A: Edit hosts file**
- **Linux/Mac:** `sudo nano /etc/hosts`
- **Windows:** `C:\Windows\System32\drivers\etc\hosts`

Add this line:
```
127.0.0.1  proai
```

**Option B: Configure your DNS server**
Add an A record pointing `proai` to your server's IP address.

### 6. Start Your Application
```bash
# Terminal 1: Start FastAPI backend
cd api
python main.py

# Terminal 2: Start Vite frontend
npm run dev
```

### 7. Access Your Application
Open your browser and navigate to:
```
http://proai
```

## Verification

Test the following URLs:
- Frontend: `http://proai`
- Backend API: `http://proai/api/`
- API Docs: `http://proai/docs`
- Health Check: `http://proai/health`

## Troubleshooting

### Issue: "502 Bad Gateway"
**Cause:** Backend services not running
**Solution:** 
```bash
# Check if services are running
curl http://localhost:8080  # Frontend
curl http://localhost:8000/api/  # Backend

# Start services if needed
```

### Issue: "Connection refused"
**Cause:** Nginx not running
**Solution:**
```bash
sudo systemctl status nginx
sudo systemctl start nginx
```

### Issue: Can't resolve "proai"
**Cause:** DNS/hosts file not configured
**Solution:** Add `127.0.0.1 proai` to `/etc/hosts`

### Issue: Port 80 already in use
**Cause:** Another service using port 80
**Solution:**
```bash
# Check what's using port 80
sudo lsof -i :80
# or
sudo netstat -tlnp | grep :80

# Change nginx to use a different port (e.g., 8888)
# In nginx.conf: listen 8888;
# Then access via: http://proai:8888
```

## Production Deployment

For production (built app), the SPA must be served from the **built** output directory, not a dev clone:

- Use **`C:/ProAI-prod/dist`** (see repo [`nginx.conf`](../nginx.conf)) unless your org standardizes a different deploy path.
- Do **not** point `root` at trees under `%USERPROFILE%\.vscode\`, Cursor project folders, or other places where you only run `npm run dev`; those cause “prod looks like old dev” mismatches.

On Windows, nginx often loads `C:\nginx\conf\nginx.conf` (see `install-services.bat`). After changing `root`, run `nginx -t` and reload nginx.

Example shape (simplified; match TLS and `location /api/` from the repo `nginx.conf`):

```nginx
server {
    listen 80;
    server_name proai your-domain.com;

    root C:/ProAI-prod/dist;
    index index.html;

    # Backend API
    location /api/ {
        proxy_pass http://localhost:8000;
        # ... same proxy settings
    }

    # Frontend (serve static files)
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## Logs Location
- Access logs: `/var/log/nginx/proai_access.log`
- Error logs: `/var/log/nginx/proai_error.log`

## Nginx Commands Reference
```bash
# Test configuration
sudo nginx -t

# Reload configuration (no downtime)
sudo nginx -s reload

# Restart nginx
sudo systemctl restart nginx

# View status
sudo systemctl status nginx

# View logs in real-time
sudo tail -f /var/log/nginx/proai_error.log
```
