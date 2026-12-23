# hewan

Tebak Hewan Buas: game 3D untuk anak. Cari hewan di kegelapan dengan senter, lalu tebak namanya. Dibuat dengan Three.js.

## Main langsung

Buka `index.html` di browser. Tidak perlu internet atau server.

## Mengubah isi

Nama, petunjuk, dan fakta hewan ada di bagian bawah `src/hewan.js`.

```sh
npm ci
npm run build   # membuat ulang index.html
```

## Deploy

Setiap push ke `main` membuat image `ghcr.io/rankoms/hewan:latest` (amd64 dan arm64) lewat GitHub Actions.

Di server, dengan `compose.yaml` dari repo ini:

```sh
docker compose pull && docker compose up -d
```

Game berjalan di port 8080. Untuk port lain: `PORT=9000 docker compose up -d`.

Contoh reverse proxy Nginx untuk `hewan.randykomara.my.id`:

```nginx
server {
    listen 80;
    server_name hewan.randykomara.my.id;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Lalu aktifkan HTTPS: `sudo certbot --nginx -d hewan.randykomara.my.id`.
