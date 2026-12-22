"""가짜 AWS(Floci)에 올린 예측 Lambda 가 제대로 배포됐는지 단계별로 검사한다. 어디가 안 됐는지와 고치는 법을 같이 보여 준다.

  cd ~/dongui-2026-winter-ai-camp-student/labs
  uv run python day4/lambda/check_aws.py

❌ 가 없으면 마지막 줄의 PREDICT_URL 을 내 서비스 폴더(~/my-energy-service)의 .env.local 에 넣는다.
이 주소는 localhost 라 내 노트북에서만 된다. Vercel 환경변수에는 넣지 않는다.
"""
import json
import re
import sys
import urllib.error
import urllib.request

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError, EndpointConnectionError

SAMPLE = {"hour": 14, "dow": 2, "lag_24": 104.47, "lag_168": 129.58, "roll_24": 85.35}

# 가짜 AWS(Floci)의 주소와 이름. deploy_floci.sh 와 같다. 키 "test" 는 진짜 키가 아니다(Floci 는 아무 값이나 받는다).
NAME = "power-predict"
REGION = "us-east-1"
KW = {"region_name": REGION, "endpoint_url": "http://localhost:4566",
      "aws_access_key_id": "test", "aws_secret_access_key": "test"}
REDEPLOY = "bash day4/lambda/deploy_floci.sh"

CFG = Config(read_timeout=90, retries={"max_attempts": 1})
results = []   # (상태, 제목)


def report(status: str, title: str, detail: str = "", hint: str = ""):
    icon = {"ok": "✅", "warn": "⚠️ ", "fail": "❌", "skip": "⏭️ "}[status]
    print(f"{icon} {title}" + (f" — {detail}" if detail else ""))
    if hint and status in ("warn", "fail"):
        print(f"     → 고치는 법: {hint}")
    results.append((status, title))


def code_of(e: ClientError) -> str:
    return e.response.get("Error", {}).get("Code", "")


def finish():
    fails = [t for s, t in results if s == "fail"]
    warns = [t for s, t in results if s == "warn"]
    print()
    if fails:
        print(f"❌ {len(fails)}개 실패: {', '.join(fails)}. 위에서 처음 ❌ 난 곳부터 고치세요.")
        sys.exit(1)
    print("✅ 예측 서버 검사 통과" + (f" (주의 {len(warns)}개: {', '.join(warns)})" if warns else ""))


print(f"[검사 대상] 로컬 Floci · 리전 {REGION} · 함수 {NAME}\n")

# 1. 로그인 (Floci 는 아무 키나 받는다. 여기서는 Floci 가 켜져 있는지를 보는 셈이다)
sts = boto3.client("sts", config=CFG, **KW)
try:
    ident = sts.get_caller_identity()
    report("ok", "1 로그인", f"계정 {ident['Account']} · {ident['Arn'].split('/')[-1]}")
except EndpointConnectionError:
    report("fail", "1 로그인", "Floci 에 연결할 수 없음", "labs 폴더에서 (cd day4 && docker compose up -d) 로 Floci 를 켜기")
    finish()
except Exception as e:  # noqa: BLE001
    report("fail", "1 로그인", str(e)[:150], "Floci 가 켜지는 중일 수 있음. 잠시 뒤 다시, 계속이면 labs 폴더에서 (cd day4 && docker compose up -d --wait)")
    finish()

lam = boto3.client("lambda", config=CFG, **KW)

# 2. 함수 상태
try:
    conf = lam.get_function_configuration(FunctionName=NAME)
except ClientError as e:
    hint = f"{REDEPLOY} 실행" if code_of(e) == "ResourceNotFoundException" else f"잠시 뒤 다시 검사, 계속이면 {REDEPLOY}"
    report("fail", "2 Lambda 함수", f"{code_of(e)}: {NAME}", hint)
    finish()
state, upd = conf.get("State"), conf.get("LastUpdateStatus")
detail = f"상태 {state}/{upd} · {','.join(conf.get('Architectures', []))} · 메모리 {conf.get('MemorySize')}MB · 제한 {conf.get('Timeout')}초"
if state == "Active" and upd in (None, "Successful"):
    report("ok", "2 Lambda 함수", detail)
else:
    report("fail", "2 Lambda 함수", f"{detail} · {conf.get('StateReason') or conf.get('LastUpdateStatusReason') or ''}",
           f"1~2분 뒤 다시 검사, 계속이면 {REDEPLOY}")
env = conf.get("Environment", {}).get("Variables", {})
bucket, prefix = env.get("MODEL_BUCKET"), env.get("MODEL_PREFIX", "models/")

# 3. 이미지
try:
    image = lam.get_function(FunctionName=NAME).get("Code", {}).get("ImageUri", "")
    report("ok" if image else "warn", "3 이미지", image.split("/")[-1] or "이미지 주소 없음",
           f"{REDEPLOY} 다시")
except ClientError as e:
    report("warn", "3 이미지", code_of(e))

# 4. S3 모델 파일
s3 = boto3.client("s3", config=CFG, **KW)
if not bucket:
    report("fail", "4 S3 모델 파일", "함수 환경변수에 MODEL_BUCKET 이 없음", f"{REDEPLOY} 다시")
else:
    missing = []
    for f in ("model.joblib", "model_info.json"):
        try:
            s3.head_object(Bucket=bucket, Key=f"{prefix}{f}")
        except ClientError as e:
            missing.append(f"{f}({code_of(e) or e.response['ResponseMetadata']['HTTPStatusCode']})")
    if missing:
        report("fail", "4 S3 모델 파일", f"s3://{bucket}/{prefix} 에 없음: {', '.join(missing)}",
               f"{REDEPLOY} 다시 (모델 파일을 S3에 다시 올림)")
    else:
        report("ok", "4 S3 모델 파일", f"s3://{bucket}/{prefix}")

# 5. 실행 역할이 S3 를 읽을 수 있는지. 진짜 AWS 라면 함수의 역할(허가 묶음)에 버킷 읽기 권한이 있어야 한다.
#    Floci 는 권한을 따지지 않아서 늘 건너뛴다. 실제로 읽었는지는 6-1 모델 출처가 알려 준다.
report("skip", "5 역할 권한(S3 읽기)", "Floci 는 권한 검사를 하지 않음")

# 6. 직접 호출 (Invoke)
try:
    r = lam.invoke(FunctionName=NAME, Payload=json.dumps(SAMPLE).encode(), LogType="Tail")
    payload = json.loads(r["Payload"].read() or b"{}")
    if r.get("FunctionError"):
        import base64
        log = base64.b64decode(r.get("LogResult", "")).decode(errors="ignore").strip().splitlines()[-6:]
        report("fail", "6 직접 호출", f"함수 안에서 오류: {payload.get('errorMessage', '')[:150]}",
               f"아래 로그를 보고 app.py 를 고친 뒤 {REDEPLOY} 로 다시 배포\n       " + "\n       ".join(log))
    else:
        body = json.loads(payload.get("body", "{}")) if "body" in payload else payload
        model = body.get("model", {})
        pred = (body.get("predictions") or [None])[0]
        if pred is None:
            report("fail", "6 직접 호출", f"예측값이 없음: {str(body)[:150]}", f"{REDEPLOY} 다시")
        else:
            report("ok", "6 직접 호출", f"예측 {pred} kW · 오차(MAE) {model.get('test_mae_kw')} · 학습 {model.get('trained_at')}")
        src = model.get("source", "")
        if src.startswith("s3://"):
            report("ok", "6-1 모델 출처", src)
        elif pred is not None:
            report("warn", "6-1 모델 출처", f"image (S3에서 못 받음: {model.get('s3_error', '')[:120]})",
                   f"4번 확인 후 {REDEPLOY} 다시. 예측은 되지만 update_model.sh 로 바꾼 모델이 반영되지 않음")
except ClientError as e:
    report("fail", "6 직접 호출", f"{code_of(e)}: {str(e)[:150]}", f"{REDEPLOY} 다시")
except BotoCoreError as e:   # 응답이 90초 안에 안 오거나 연결이 끊긴 경우 (오류 글 대신 안내를 보여 준다)
    report("fail", "6 직접 호출", f"응답 없음: {type(e).__name__}",
           f"1~2분 뒤 다시 (함수가 처음 켜지는 중일 수 있음). 계속이면 {REDEPLOY} 다시")

# 7~9. 함수 URL (서비스의 API 계층이 부르는 주소. .env.local 의 PREDICT_URL 에 넣는 값)
url = ""
try:
    uc = lam.get_function_url_config(FunctionName=NAME)
    url = uc["FunctionUrl"]
    # Floci 의 <id>.lambda-url.<리전>.localhost 주소는 macOS 에서만 풀림 → 같은 함수를 부르는 경로 방식으로
    m = re.match(r"^https?://([^./]+)\.lambda-url\.[^/]+\.localhost:(\d+)/?$", url)
    if m:
        url = f"http://localhost:{m.group(2)}/lambda-url/{m.group(1)}/"
    report("ok" if uc.get("AuthType") == "NONE" else "fail", "7 함수 URL 설정", f"{url} · 인증 {uc.get('AuthType')}",
           "인증 방식이 NONE 이어야 서비스가 부를 수 있음. " + REDEPLOY)
except ClientError as e:
    report("fail", "7 함수 URL 설정", code_of(e), f"{REDEPLOY} 다시")


def post(body: dict):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            return res.status, res.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="ignore")


if url:
    try:
        status, text = post(SAMPLE)
        if status == 200 and "predictions" in text:
            report("ok", "8 함수 URL 호출 (인터넷에서처럼)", f"HTTP {status}")
        else:
            report("fail", "8 함수 URL 호출 (인터넷에서처럼)", f"HTTP {status}: {text[:150]}", f"{REDEPLOY} 다시")
        status, text = post({"hour": 14})
        report("ok" if status == 400 else "warn", "9 잘못된 입력 거르기", f"HTTP {status} (400 이 정상)",
               "app.py 의 입력 검사 확인")
    except Exception as e:  # noqa: BLE001
        report("fail", "8 함수 URL 호출 (인터넷에서처럼)", str(e)[:150], f"잠시 뒤 다시, 계속이면 {REDEPLOY}")
else:
    report("skip", "8 함수 URL 호출 (인터넷에서처럼)", "함수 URL 이 없어 건너뜀", "7 부터")
    report("skip", "9 잘못된 입력 거르기", "함수 URL 이 없어 건너뜀", "7 부터")

finish()
if url:
    print(f"\nPREDICT_URL={url}")
    print("   ↑ 내 서비스 폴더(~/my-energy-service)의 .env.local 에 넣으세요. 내 노트북에서만 되는 주소입니다 (Vercel 환경변수에는 넣지 않습니다)")
