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

Game berjalan di `127.0.0.1:3003`. Tambahkan ke Caddyfile:

```
hewan.randykomara.my.id {
        reverse_proxy 127.0.0.1:3003
}
```

Lalu muat ulang Caddy: `sudo systemctl reload caddy`. HTTPS diurus otomatis oleh Caddy setelah DNS domain mengarah ke server.
