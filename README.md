# FashionStore Frontend

![CI Status](https://github.com/Luoihoc111/Fashion-Store-FE/actions/workflows/ci.yml/badge.svg)

Giao diện người dùng & cổng quản trị Admin cho hệ thống **FashionStore**, xây dựng bằng **React + TypeScript + Vite + Tailwind CSS**.

## Yêu cầu môi trường
- **Node.js 18+ / LTS**

## Chạy ứng dụng (`http://localhost:3000`)
```bash
npm install
npm run dev
```
*(Đảm bảo Backend đang chạy ở `http://localhost:8090`, cấu hình trong `.env` với `VITE_API_URL=http://localhost:8090/api/v1`.)*

## Quy trình CI/CD (GitHub Actions + Docker)
- **CI (`.github/workflows/ci.yml`)**: tự động chạy `npm ci`, `npm run lint` (`tsc --noEmit`) và `npm run build` trên mọi `push` (`main`, `dat`, `hung`) và `pull_request` vào `main`.
- **CD (`.github/workflows/cd.yml`)**: chỉ chạy trên nhánh `main` sau khi job `test` PASS (`needs: test`), tự động build & push Nginx Docker image lên **Docker Hub**.
- **Cấu hình GitHub Secrets** (`Settings > Secrets and variables > Actions`):
  - `DOCKERHUB_USERNAME`: tên tài khoản Docker Hub
  - `DOCKERHUB_TOKEN`: Access Token của Docker Hub
- **Chạy bằng Docker Compose**:
  ```bash
  docker compose up -d --build
  ```
