# LoreVault (가칭) — 로컬 파일 기반 세계관/사건 관리기 개발 명세서 (README)

본 프로젝트는 대체역사/세계관 문서와 사건(에피소드/플롯 포인트)을 로컬 파일로 관리하면서, 검색·태그·연결(위키링크)·백링크·타임라인 뷰를 제공하는 개인용 툴을 제작한다.  
원본 데이터는 사용자의 로컬 파일(vault)이며, 앱은 이를 인덱싱(SQLite)하여 빠른 탐색 UI를 제공한다. 인덱스는 언제든 재생성 가능해야 한다.

---

## 1. 목표(Goals)

1) 로컬 파일이 “단일 진실 소스(Source of Truth)”가 되도록 설계한다.  
2) 엔티티(설정/인물/장소/사건)를 마크다운 문서로 저장한다.  
3) 문서 간 연결은 위키링크([[...]]), 관계는 frontmatter로 구조화한다.  
4) 인덱스(SQLite, FTS5)로 검색/필터/백링크/타임라인을 빠르게 제공한다.  
5) 개인용 사용을 전제로 하며 서버는 사용하지 않는다.

---

## 2. 비목표(Non-goals)

- 온라인 협업(실시간 동시 편집), 권한/역할 기반 접근 제어
- 클라우드 동기화 기능 자체(단, vault 폴더를 사용자가 OneDrive/Dropbox/Git 등으로 동기화하는 것은 허용)
- World Anvil UI/브랜딩의 재현(기능적 동등성만 일부 참고)

---

## 3. 사용자 시나리오

- 세계관 설정을 Article로 정리하고, 사건(Event)을 타임라인으로 배열한다.
- 사건 문서에서 등장인물/장소를 [[링크]]로 연결해 탐색한다.
- “특정 인물이 참여한 사건만” 필터링해 시놉시스 정리한다.
- “깨진 링크(대상 문서 없음)”를 찾아 누락된 문서/슬러그를 정리한다.
- 작업 상태(status: outline/draft/final)를 기준으로 진행률을 관리한다.

---

## 4. 핵심 설계 원칙

- 파일 우선(File-first): 모든 콘텐츠는 파일에 저장한다.
- 인덱스는 파생 데이터(Derived): SQLite 인덱스는 삭제/재생성 가능해야 한다.
- 안정적 식별자: 파일명 변경/제목 변경에도 참조가 깨지지 않도록 ID/slug 정책을 둔다.
- 변경 감지: 파일 변경을 감지하여 점진 인덱싱(Incremental indexing)한다.
- 이식성: vault 폴더만 복사하면 다른 PC에서도 그대로 사용 가능해야 한다.

---

## 5. 기술 스택(권장)

- 앱: Tauri + React (대안: Electron + React)
- 데이터:
  - 원본: Markdown(.md) + YAML frontmatter
  - 인덱스: SQLite(+ FTS5)
- 파일 감지: OS file watcher (Tauri plugin / Node watcher)
- 마크다운 에디터: 초기에는 단순 textarea + preview, 이후 교체 가능(Monaco/CodeMirror 등)

---

## 6. Vault(프로젝트) 구조

vault/
- articles/
- characters/
- locations/
- events/
- factions/            (선택)
- media/               (이미지/첨부)
- _index/              (앱 생성: SQLite, 캐시)
- _config.yml          (프로젝트 설정)

규칙
- 사용자가 vault 외부 파일을 직접 편집할 수 있어야 하며, 앱은 이를 인식해야 한다.
- _index/는 삭제해도 데이터 유실이 없어야 한다(재생성 가능).

---

## 7. 문서 포맷 규격

### 7.1 공통 규격 (YAML frontmatter)

모든 문서는 다음 필드를 가질 수 있다.

- id: string (필수, 불변)
- type: article | character | location | event | faction (필수)
- title: string (필수)
- slug: string (권장, 불변. 없으면 앱이 생성)
- tags: string[] (선택)
- status: outline | draft | final (선택, 기본 draft)
- created: ISO datetime (선택)
- updated: ISO datetime (선택, 앱이 보정 가능)
- aliases: string[] (선택, 제목/명칭 변형)
- summary: string (선택, 1~3문장)

권장 ID 규칙(예)
- article: art_YYYYMMDD_### 또는 art_<uuid-short>
- character: char_...
- location: loc_...
- event: evt_...
- faction: fac_...

slug 규칙(권장)
- 소문자, 하이픈(-), 영숫자 중심. 한글도 허용하되 일관성 유지.
- 위키링크는 기본적으로 slug를 사용: [[slug]] 또는 [[slug|표시명]]

### 7.2 엔티티별 추가 필드

Event
- date_start: { era?: string, year: number, month?: number, day?: number } | string(ISO)
- date_end: 동일 형식(선택)
- participants: string[] (character id/slug)
- locations: string[] (location id/slug)
- factions: string[] (faction id/slug)
- arc: string (선택, 이야기 묶음/시즌)
- importance: 1..5 (선택)

Character
- birth: 날짜(동일 형식) (선택)
- death: 날짜(동일 형식) (선택)
- roles: string[] (선택)
- affiliations: string[] (faction id/slug) (선택)

Location
- region: string (선택)
- coordinates: string 또는 {x,y} (선택)
- parent: string (상위 장소 id/slug, 선택)

Faction
- leader: string (character id/slug, 선택)

### 7.3 본문 링크(위키링크) 규칙

- [[target]] 또는 [[target|label]]
- target은 기본적으로 slug를 사용한다.
- 앱은 파싱해 아웃링크(outgoing)와 백링크(backlink)를 구성한다.
- 깨진 링크(broken link): target에 해당하는 문서를 찾지 못하는 경우.

---

## 8. 인덱스(SQLite) 설계(초안)

인덱스 파일: vault/_index/index.sqlite

테이블(예)
1) entities
- id (PK)
- type
- title
- slug (UNIQUE)
- path (UNIQUE)
- tags_json
- status
- summary
- updated_at (파일 mtime 기반)
- content_hash (선택: 변경 감지)

2) links
- from_id
- to_slug (해결 전)
- to_id (해결 후, nullable)
- context_snippet (선택)
- PRIMARY KEY(from_id, to_slug)

3) backlinks_view (뷰로 생성 가능)
- to_id
- from_id

4) relations (명시 관계)
- from_id
- rel_type (participant/location/faction/parent/leader 등)
- to_id
- meta_json

5) events
- id (FK entities.id)
- date_start_norm (정렬용 숫자/문자)
- date_end_norm
- arc
- importance

6) fts_entities (FTS5)
- title, content, tags, summary
- rowid = entities.rowid 매핑

정규화 날짜(date_*_norm)
- ISO 날짜면 YYYYMMDD 정수화
- 가상 연호면 (era_id, year, month, day) → 문자열/정수로 일관 정렬 규칙 정의

---

## 9. 인덱싱 파이프라인

### 9.1 전체 인덱싱(Initial Build)
1) vault 스캔(폴더 규칙 기반)
2) 각 md 파일:
   - frontmatter 파싱
   - 본문 추출
   - 위키링크 추출
   - entities upsert
   - fts 업데이트
   - links upsert(to_slug는 우선 저장)
   - 명시 관계(participants/locations 등) relations upsert
3) 두 번째 패스(링크 해결):
   - links.to_slug → entities.slug 매칭해 links.to_id 채움
4) broken link 목록 생성

### 9.2 증분 인덱싱(Incremental)
- 파일 watcher로 create/update/delete 감지
- 변경된 파일만 재파싱 및 관련 레코드 갱신
- slug 변경 시:
  - 링크 재해결 필요
  - aliases를 활용해 구 slug도 매핑(선택)

---

## 10. 화면/기능 명세(MVP)

### 10.1 프로젝트
- vault 열기(폴더 선택)
- 최근 프로젝트 목록
- 인덱스 재생성 버튼
- 설정(_config.yml) 편집(기본값 제공)

### 10.2 탐색
- 좌측: 타입/태그/상태 필터 + 검색창
- 중앙: 목록(정렬: 업데이트/제목/타입)
- 우측: 상세(본문 미리보기, 메타, 아웃링크/백링크)

### 10.3 편집
- 마크다운 편집(실시간 저장)
- frontmatter 폼 편집(최소: title/tags/status, Event는 날짜/참여자/장소)
- 위키링크 자동완성(제목/슬러그)

### 10.4 링크/백링크
- 아웃링크 목록
- 백링크 목록(“나를 참조하는 문서”)
- 깨진 링크 목록 + “새 문서 생성” 버튼(템플릿 적용)

### 10.5 타임라인(Event)
- 이벤트 리스트 타임라인(정렬: date_start)
- 필터: tags, arc, participant, location, status
- 클릭 시 Event 상세/편집 이동

---

## 11. 템플릿(초안)

### Event 템플릿
---
id: evt_YYYYMMDD_001
type: event
title: ""
slug: ""
tags: []
status: draft
date_start:
  era: "AD"
  year: 0
  month: 1
  day: 1
date_end:
participants: []
locations: []
factions: []
arc: ""
importance: 3
summary: ""
---

### 개요
- 

### 전개
- 

### 결과/여파
- 

### 관련 링크
- [[...]]
- [[...]]


(Article/Character/Location/Faction 템플릿도 동일 구조로 추가)

---

## 12. 예외/에러 처리 요구사항

- frontmatter가 없거나 깨진 파일: “복구 모드”로 열고, 최소 필드 자동 생성(id/type/title)
- 중복 slug: 충돌 UI 제공(자동 suffix 부여 또는 사용자 선택)
- 깨진 링크: 목록화 + 생성/리매핑 도구 제공
- 인덱스 손상: 삭제 후 재생성 가능해야 함

---

## 13. 테스트 요구사항(MVP 수준)

- 위키링크 파싱: [[a]], [[a|b]], 중첩/코드블록/인라인코드 제외 규칙
- 인덱싱 정확성: 파일 수정/삭제 시 DB 반영
- 검색: FTS 결과와 필터 결합 동작
- 타임라인 정렬: 날짜 케이스(ISO/가상 연호)별 정렬 일관성
- 성능: 5,000 문서 수준에서 검색/목록 응답 200ms~1s 내(환경 의존)

---

## 14. 개발 티켓(Phase 계획)

Phase 0: 부트스트랩
- [ ] vault 선택/열기
- [ ] 기본 폴더 구조 생성/검증
- [ ] SQLite 초기화, 스키마 생성

Phase 1: 인덱서
- [ ] md + frontmatter 파서
- [ ] 위키링크 추출기
- [ ] 전체 인덱싱(스캔→업서트→링크해결)
- [ ] FTS 검색 구축

Phase 2: UI 기본
- [ ] 목록/상세 뷰
- [ ] 검색/필터 UI
- [ ] 마크다운 편집/미리보기

Phase 3: 관계/타임라인
- [ ] Event 메타 폼(날짜/참여자/장소)
- [ ] 타임라인 리스트 뷰 + 필터
- [ ] 백링크 패널/깨진 링크 패널

Phase 4: 품질/유틸
- [ ] 파일 watcher 증분 인덱싱
- [ ] slug 변경/충돌 처리
- [ ] 인덱스 재생성/복구

---

## 15. 라이선스/개인용

- 개인 사용 목적. 외부 배포/판매는 범위 밖.
- vault 폴더는 사용자가 소유하며, 앱 삭제 후에도 데이터가 남는다.

---

## 16. 다음 파트(Codex 이관 후 진행 제안)

1) DB 스키마 및 인덱서 구현부터 착수(Phase 0~1)
2) 이어서 최소 UI(Phase 2) → 타임라인/백링크(Phase 3)
3) 마지막으로 watcher/충돌처리(Phase 4)

이 README는 v0.1 초안이며, 구현 과정에서 필드/테이블은 확장될 수 있다.
