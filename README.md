# 서대문 유인원 연구회 | SDM APE LAB

인터랙티브 3D 얼굴 모델 기반 포트폴리오.

## Features

- 3D 얼굴 모델 인터랙션
- 커스텀 커서/글로우
- 스크램블 텍스트 애니메이션
- 아카이브/방명록
- 다국어 번역 UI (현재 하드코딩 텍스트)

## Run

```bash
npm install
npm run dev
```

Full stack (프론트+백엔드):

```bash
npm run dev:full
```

## Admin

- 열기: `Ctrl + Shift + A` (Mac: `Cmd + Shift + A`)
- Archive는 서버 환경 변수 `ADMIN_PASSWORD`로 인증합니다. Cloudflare Pages의 Production 환경에 새 비밀 값으로 설정한 뒤 배포하세요. 로컬에서는 `ADMIN_PASSWORD`를 설정한 셸에서 `npm run dev:full`을 실행합니다.
- Archive의 숨기기 / 다시 공개 버튼으로 게시물의 노출을 변경합니다. 기존 게시물은 기본 공개입니다. 숨긴 글은 공개 목록과 공개 API 응답에서 제외되지만 이미 공유한 파일 및 외부 링크는 직접 열 수 있습니다.

## Admin Architecture

- 로컬: Archive는 `public/archive-data.json`에서 시작하며 수정본은 Git에서 제외한 `archive.local`에 저장합니다.
- 로컬 업로드: `public/uploads/`에 저장, URL은 `/uploads/파일명`
- 배포(Pages): `functions/api/upload.js`가 **R2(UPLOADS_R2)** 로 업로드, 공개 URL 반환
- 업로드 가능 형식: JPEG, PNG, GIF, WebP, MP4, WebM, QuickTime (최대 50MB)
- 수정/삭제: 관리자 페이지에서 항목 편집/삭제 시 JSON 갱신 + 업로드 파일 삭제 처리

## Structure

```
sdm-ape-lab/
├── src/
├── public/
├── functions/
├── docs/
├── scripts/
├── server.js
├── index.html
└── vite.config.ts
```
