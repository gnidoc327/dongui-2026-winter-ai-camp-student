---
name: team-deploy
description: 앱을 실습 서버(EC2)에 도커로 배포하고 잘 도는지 확인한다. 도커로 DB나 다른 프로그램을 더할 때도 쓴다. "배포해 줘", "서버에 올려 줘", "Grafana 띄워 줘"라고 할 때 쓴다.
---

# 서버에 배포하기

배포는 팀에서 **서버 한 대**에만 한다. `AGENTS.md`의 '배포하는 서버'를 보고, 지금 서버가 맞는지 묻는다. 서버 번호는 `hostname`을 쳤을 때 끝에 나오는 두 자리다.

## 순서

1. `git pull --no-rebase --no-edit`로 최신을 받고 `uv run check.py`를 통과시킨다.
2. LLM을 쓰는 앱이면 `.env`를 확인한다. **키 값은 출력하지 않고 있는지만 본다**: `grep -c '^GEMINI_API_KEY=.' .env`가 1이어야 한다.
   도커 안에서는 Kiro와 Ollama를 부를 수 없으니 `LLM_PROVIDER=gemini`여야 한다.
3. 자리가 있는지 본다: `df -h /`에 5GB, `free -h`의 available에 2GB는 남아 있어야 한다.
   디스크가 모자라면 `docker builder prune -f`로 도커가 만들다 남긴 것을 지운다. 데이터 폴더는 지우지 않는다.
4. `docker compose up -d --build`로 켠다. 처음에는 2~3분, 다음부터는 몇 초다.
5. 확인한다. 셋 다 맞아야 배포된 것이다.
   - `docker compose ps`에 `running`
   - `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:7863/`에 `200`
   - `docker compose logs --tail 30 app`에 오류가 없음
6. 주소를 알려 준다. 지금 브라우저에서 쓰는 편집기 주소 뒤에 `:17863`을 붙인 것이다. 편집기에 로그인한 사람만 볼 수 있다.
7. `CHANGELOG.md`에 무엇을 배포했는지 적는다.

누구나 볼 수 있게 열어 달라고 하면, 직접 하지 않고 이 명령을 알려 준다: labs 폴더에서 `bash project/public.sh on`.
`.env`에 `DEPLOY_PORT`를 적어 다른 번호로 배포했으면 그 번호를 뒤에 붙인다(`bash project/public.sh on 7861`). 주소도 그 번호 앞에 1을 붙인 것이다.
열기 전에 화면에 실제 데이터가 그대로 보이지 않는지 같이 확인한다.

## 도커로 다른 프로그램을 더할 때

`compose.yaml`에 서비스를 하나 더한다. 새 폴더나 `docker run`으로 따로 띄우지 않는다. 그래야 팀원도 같은 것을 켠다.

- arm64 이미지가 있는지 먼저 본다: `docker manifest inspect 이미지:태그`에 `arm64`
- `restart: unless-stopped`, `mem_limit`, 이름 붙인 볼륨을 넣는다.
- 앱에서 부를 때는 `localhost`가 아니라 서비스 이름을 쓴다(예: `db:5432`).
- 화면이 있는 것만 포트를 연다. `127.0.0.1:3001:3000`처럼 밖에서 보이는 번호(3000, 3001, 7861, 7862) 가운데 안 쓰는 것을 고른다.
- 비밀번호는 `.env`에 두고 `.env.example`에는 이름만 적는다.
- 무거운 것(메모리 1GB 넘게 쓰는 것)은 하나만 켠다. 서버 메모리는 8GB다.
