# 용어집: 처음 듣는 말 한 줄 풀이

수업에 나오는 말을 나오는 순서대로 모았습니다.  
외울 것이 아니라 **막힐 때 찾아보는 표**입니다.

`Ctrl + F`(macOS는 `⌘ + F`)로 찾으세요.  
한국어로도 영어로도 찾을 수 있습니다.

- 같은 말이 여러 날 나오면 처음 나온 날에만 있습니다.
- 더 알고 싶으면 "더 보기"를 누릅니다.  
  안 읽어도 실습은 할 수 있습니다.

## 1일차: 개발 환경과 AI 기초

| 말 | 뜻 | 처음 나오는 곳 | 더 보기 |
|---|---|---|---|
| **터미널(Terminal)** | 글자로 명령을 쳐서 컴퓨터에 일을 시키는 창<br>Windows에서는 WSL2(Ubuntu) 터미널을 씁니다 | 2교시 |  |
| **셸(zsh, bash)** | 터미널 안에서 명령을 받아 실행해 주는 프로그램 | 2교시 |  |
| **리눅스·Ubuntu** | Windows·macOS 같은 운영체제<br>Ubuntu는 리눅스의 한 종류 | 2교시 |  |
| **WSL2** | Windows 안에서 리눅스를 함께 돌리는 Windows 기능<br>시작 메뉴의 Ubuntu를 누르면 그 리눅스의 터미널이 열립니다 | 2교시 | [더 보기](https://learn.microsoft.com/ko-kr/windows/wsl/about) |
| **sudo** | 이 명령을 관리자 권한으로 실행하라는 말 | 2교시 |  |
| **패키지 관리자(apt, Homebrew)** | 이름만 치면 프로그램을 내려받아 설치해 주는 도구<br>터미널의 앱스토어 | 2교시 |  |
| **Oh My Zsh** | zsh의 모양과 편한 기능을 쉽게 켜게 해 주는 도구 | 2교시 | [더 보기(영어)](https://ohmyz.sh/) |
| **BIOS·가상화** | BIOS: 컴퓨터를 켤 때 여는 기본 설정 화면<br>가상화: 컴퓨터 안에서 다른 컴퓨터를 하나 더 돌리게 하는 기능 | 2교시 |  |
| **git·저장소** | git: 파일이 바뀐 기록을 남기는 도구<br>저장소: 그 기록과 파일이 든 폴더 | 2교시 | [더 보기](https://git-scm.com/book/ko/v2/시작하기-버전-관리란%3F) |
| **패키지** | 남이 만들어 둔 코드 묶음 | 3교시 | [더 보기](https://docs.python.org/ko/3/tutorial/venv.html) |
| **uv** | Python과 패키지를 설치하고 실행해 주는 도구 | 3교시 | [더 보기(영어)](https://docs.astral.sh/uv/) |
| **가상환경(.venv)** | 이 실습에서만 쓰는 Python과 패키지를 담은 폴더<br>작업마다 따로 두는 공구함 | 2교시 | [더 보기](https://docs.python.org/ko/3/tutorial/venv.html) |
| **노트북(Jupyter Notebook)·셀(Cell)** | 설명과 코드가 한 화면에 있는 실습 파일<br>셀은 그 안의 칸 하나 | 3교시 |  |
| **절** | 노트북이나 README 안의 번호 붙은 큰 제목<br>"2절까지"는 번호 2 제목의 셀까지 하라는 뜻입니다 | 3교시 |  |
| **JupyterLab** | 브라우저에서 노트북(실습 파일)을 열고 실행하는 프로그램<br>`bash setup.sh`가 끝나면 켜집니다 | 3교시 | [더 보기(영어)](https://jupyterlab.readthedocs.io/en/stable/) |
| **커널(Kernel)** | 노트북의 코드를 실제로 실행해 주는 프로그램<br>노트북 오른쪽 위에서 수업용(`.venv`)을 고릅니다 | 4교시(세팅 가이드) |  |
| **localhost** | 내 컴퓨터 자신을 가리키는 주소 | 2교시 |  |
| **IDE·CLI** | IDE: 코드를 쓰는 편집기 프로그램<br>CLI: 터미널에서 글자로 쓰는 프로그램 | 3교시 |  |
| **Kiro** | 말로 시키면 파일을 읽고 고치고 명령까지 실행하는 AI 코딩 도구 | 3교시 | [더 보기(영어)](https://kiro.dev/docs/) |
| **에이전트·코딩 에이전트** | 스스로 여러 단계를 거쳐 일을 끝내는 AI<br>코드 쓰는 일을 맡으면 코딩 에이전트 | 3교시(자세히는 3일차) | [더 보기](https://aws.amazon.com/ko/what-is/ai-agents/) |
| **Steering** | Kiro가 일할 때마다 먼저 읽는 규칙 파일 | 3교시, 노트북 1-5 |  |
| **MCP** | AI에 외부 도구를 꽂는 공통 규격<br>AI의 USB 단자 | 3교시 | [더 보기(영어)](https://modelcontextprotocol.io/docs/getting-started/intro) |
| **Node.js** | JavaScript로 만든 프로그램을 내 컴퓨터에서 돌려 주는 프로그램 | 3교시 |  |
| **LLM** | 글을 아주 많이 읽고 다음에 나올 말을 예측하도록 배운 모델 | 4교시 | [더 보기](https://aws.amazon.com/ko/what-is/large-language-model/) |
| **생성형 AI** | 글·그림을 새로 만들어 내는 AI | 6교시 |  |
| **로컬·클라우드 LLM** | 로컬: 내 노트북이 계산<br>클라우드: 회사의 큰 컴퓨터가 계산하고 답만 보냄 | 4교시 |  |
| **Ollama** | 모델 파일을 내려받아 내 노트북에서 돌려 주는 프로그램 | 3교시 | [더 보기(영어)](https://ollama.com) |
| **파라미터(Parameter)** | 모델 속 숫자 하나하나<br>`4b`는 약 40억 개라는 뜻 | 4교시 |  |
| **프롬프트(Prompt)** | LLM에게 보내는 글 | 4교시(자세히는 2일차) |  |
| **토큰(Token)** | LLM이 글을 읽고 쓰는 단위(낱말이나 글자 몇 개)<br>한글은 대략 두 글자에 하나 | 4교시(자세히는 2일차) |  |
| **CPU / 메모리(Memory)** | CPU: 컴퓨터의 기본 계산 장치<br>메모리: 켜 둔 프로그램을 올려 두는 자리<br>모델 파일이 통째로 들어가야 돎 | 4교시 |  |
| **한도(Rate Limit)** | 정해진 시간에 부를 수 있는 횟수<br>넘으면 `429` 오류가 나고 기다리면 풀림 | 4교시 |  |
| **GPU** | 같은 계산을 한꺼번에 하는 장치(그래픽카드에 든 것)<br>있으면 LLM이 빨라짐 | 4교시 |  |
| **API** | 프로그램이 다른 회사의 서비스를 불러 쓰는 창구 | 4교시 | [더 보기](https://aws.amazon.com/ko/what-is/api/) |
| **API 키(API Key)·.env** | API 키: 그 창구에 내는 출입증<br>.env: 키를 적어 두는 설정 파일 | 3·4교시 |  |
| **크레딧** | 미리 채워 두고 쓸 때마다 줄어드는 사용량 | 3교시 |  |
| **Docker(이미지 Image·컨테이너 Container)** | 프로그램을 필요한 것까지 한 상자에 담아 돌리는 도구<br>이미지: 담아 둔 상자<br>컨테이너: 돌고 있는 상자 | 3교시 | [더 보기](https://aws.amazon.com/ko/docker/) |
| **AWS·AWS CLI** | AWS: 아마존의 클라우드 서비스<br>AWS CLI: 거기에 터미널로 명령을 보내는 도구 | 3교시 |  |
| **가짜 AWS(Floci)** | 오픈소스 AWS 에뮬레이터<br>AWS와 같은 API를 내 노트북에서 받아 처리해, 계정과 요금 없이 연습하게 해 줌 | 4교시(3, 4일차에 씀) | [더 보기(영어)](https://github.com/floci-io/floci) |
| **Gradio** | 파이썬 함수 하나를 웹 화면으로 바꿔 주는 도구 | 5교시, 노트북 1-5 | [더 보기(영어)](https://www.gradio.app/guides/quickstart) |
| **머신러닝(Machine Learning, ML)** | 규칙을 사람이 짜지 않고 데이터에서 배우는 방법 | 6교시 | [더 보기](https://developers.google.com/machine-learning/intro-to-ml/what-is-ml?hl=ko) |
| **모델(Model)·학습(Training)** | 모델: 입력을 넣으면 답이 나오는 계산식<br>학습: 오차가 줄도록 그 속의 숫자를 고치는 일 | 6교시 |  |
| **정답(Label)** | 맞혀야 하는 진짜 값 | 6교시 |  |
| **예측·추론(Prediction, Inference)** | 모델이 낸 답<br>LLM에서는 Inference(추론)라고도 함 | 6교시 |  |
| **오차(Error)** | 예측과 정답의 차이 | 6교시 |  |
| **피처(Feature)** | 모델에 넣는 입력 정보 | 6교시, 노트북 1-6 |  |
| **지도(Supervised)·비지도(Unsupervised) 학습** | 지도: 정답이 있는 데이터로 배움<br>비지도: 정답 없이 평소 모습을 익힘 | 6교시 |  |
| **강화 학습(Reinforcement Learning)** | 해 보고 보상을 받으며 배우는 방법<br>로봇, 게임에 씀 | 6교시 |  |
| **학습 데이터(Train Data)·검증 데이터(Validation Data)·평가 데이터(Test Data)** | 배울 때 쓰는 데이터, 설정을 고를 때 쓰는 데이터, 마지막 채점에만 쓰는 데이터 | 6교시 |  |
| **데이터 누수(Data Leakage)** | 맞힐 때 알 수 없는 미래 정보가 학습에 섞여 실력이 부풀려지는 것 | 6교시(자세히는 2일차) |  |
| **MAE(Mean Absolute Error, 평균 절대 오차)** | 예측과 실제의 차이를 평균 낸 값<br>작을수록 좋음 | 6교시 |  |
| **과적합(Overfitting)** | 학습 데이터만 외워서 새 데이터에서 틀리는 것 | 6교시, 노트북 1-6 | [더 보기](https://developers.google.com/machine-learning/crash-course/overfitting/overfitting?hl=ko) |
| **Decision Tree(결정 트리)** | 질문을 이어 가며 답을 정하는 모델 | 6교시, 노트북 1-6 | [더 보기(영어)](https://scikit-learn.org/stable/modules/tree.html) |
| **scikit-learn** | 머신러닝 모델을 모아 둔 파이썬 패키지 | 노트북 1-6 | [더 보기(영어)](https://scikit-learn.org/stable/modules/tree.html) |

## 2일차: 전력 데이터와 LLM

| 말 | 뜻 | 처음 나오는 곳 | 더 보기 |
|---|---|---|---|
| **kW / kWh** | kW는 전기를 쓰는 세기, kWh는 그렇게 쓴 양<br>1kW로 1시간 쓰면 1kWh | 1교시 · 2-1 |  |
| **유효전력 / 무효전력** | 유효전력은 실제 일에 쓰인 전력(kW)<br>무효전력은 일은 하지 않고 오가기만 하는 전력<br>많으면 역률이 낮아짐 | 1교시 · 2-1 |  |
| **역률** | 받아 온 전기 가운데 실제 일에 쓰인 비율(%) | 1교시 · 2-1 | [더 보기](https://ko.wikipedia.org/wiki/역률) |
| **시계열(Time Series)** | 시간 순서대로 쌓인 값 | 1교시 |  |
| **리샘플링(Resampling)** | 5초 값을 1분, 1시간으로 묶어 줄이는 일 | 1교시 · 2-1 |  |
| **결측치(Missing Value)** | 통신이 끊기는 등으로 비어 있는 값 | 1교시 · 2-1 |  |
| **분전반** | 들어온 전기를 여러 곳으로 나눠 보내는 상자 | 1교시 · 2-1 |  |
| **AGENTS.md** | 여러 코딩 AI가 함께 읽는 규칙 파일의 이름 | 1교시 · 2-1 | [더 보기(영어)](https://agents.md/) |
| **마크다운** | `#`은 제목, `-`는 목록으로 적는 글 형식 | 1교시 · 2-1 |  |
| **경부하·중간부하·최대부하** | 요금표가 정한 싼 시간, 중간 시간, 비싼 시간 | 2교시 · 2-2 | [더 보기](https://www.khan.co.kr/article/202604150600101) |
| **계약전력** | 최대 이만큼까지 쓰겠다고 한전과 약속한 kW | 1교시 · 2-2 |  |
| **피크** | 전기를 가장 세게 쓴 순간의 kW | 1교시 · 2-2 |  |
| **히트맵(Heatmap)** | 값이 클수록 진하게 칠한 표 | 2교시 · 2-2 |  |
| **배출계수** | 전기 1kWh를 쓸 때 나오는 이산화탄소의 양(kg) | 2교시 · 2-2 |  |
| **탄소국경조정제도** | 유럽연합이 철강 같은 수입품에, 만들 때 나온 탄소만큼 비용을 매기는 제도 | 2-2 | [더 보기](https://ko.wikipedia.org/wiki/탄소국경조정제도) |
| **System Prompt(역할 지시)** | 대화 내내 지킬 역할과 규칙을 적는 자리 | 2-3 |  |
| **컨텍스트(Context)** | 프롬프트에 함께 넣어 주는 참고 자료 | 3교시 · 2-3 | [더 보기(영어)](https://docs.ollama.com/context-length) |
| **컨텍스트 엔지니어링** | LLM에게 무엇을 골라 넣어 줄지 정하는 일 | 2-3 | [더 보기(영어)](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) |
| **환각(Hallucination)** | LLM이 모르는 것도 그럴듯하게 지어내는 것 | 3교시 · 2-3 |  |
| **temperature** | 다음 토큰을 고를 때 1등만 고를지, 2·3등도 고를지 정하는 값 | 3교시 · 2-3 |  |
| **추론 모델** | 답을 쓰기 전에 풀이 과정을 먼저 만드는 LLM<br>어려운 문제에 강하지만 토큰과 시간이 더 듦 | 2-3 | [더 보기](https://ko.wikipedia.org/wiki/추론_모델) |
| **멀티모달** | 글과 그림을 함께 읽는 것 | 3교시 · 2-3 |  |
| **회귀(Regression)** | 숫자를 맞히는 문제 | 4교시 · 2-4 |  |
| **Baseline(견줄 기준)** | 모델이 쓸모 있는지 견줄, 정해진 규칙대로만 답하는 방법 | 4교시 · 2-4 |  |
| **Lag / Rolling** | Lag: 몇 시간 전의 값<br>Rolling: 최근 몇 시간의 평균<br>예측에 넣는 피처로 씀 | 4교시 · 2-4 |  |
| **앙상블(Ensemble)** | 모델 여러 개를 합치는 것 | 2-4 |  |
| **Gradient Boosting(그래디언트 부스팅)** | 앞 트리가 틀린 만큼을 다음 트리가 고치도록 차례로 배우는 방법 | 2-4 | [더 보기](https://developers.google.com/machine-learning/decision-forests/intro-to-gbdt?hl=ko) |
| **Hook** | "어떤 일이 생기면 자동으로 이걸 해라"를 정해 두는 기능 | 4교시 · 2-4 | [더 보기(영어)](https://kiro.dev/docs/hooks/) |
| **이상치(Outlier)** | 평소와 크게 다른 값 | 5교시 |  |
| **이상탐지(Anomaly Detection)** | 평소와 다른 때를 찾는 일 | 5교시 |  |
| **z-점수(z-score)** | 평소 흔들림의 몇 배나 벗어났는지 잰 값 | 5교시 · 2-5 |  |
| **임계값(Threshold)** | 경보를 울릴 기준 | 5교시 · 2-5 |  |
| **IsolationForest** | 값을 아무 데서나 잘라 나눌 때 빨리 혼자 떨어지는 점을 이상으로 보는 모델 | 5교시 · 2-5 | [더 보기(영어)](https://scikit-learn.org/stable/auto_examples/ensemble/plot_isolation_forest.html) |
| **재현율(Recall)** | 진짜 이상 가운데 찾아낸 비율 | 1일차 6교시, 5교시 · 2-5 | [더 보기](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall?hl=ko) |
| **정밀도(Precision) / 오탐(False Alarm)** | 정밀도는 경보 가운데 진짜의 비율, 오탐은 헛경보 | 5교시 · 2-5 |  |
| **예지보전(Predictive Maintenance)** | 고장 나기 전에 조짐을 찾아 미리 손보는 일 | 5교시 · 2-5 |  |
| **JSON** | 중괄호 안에 "이름": 값을 짝지어 적는 글 형식 | 6교시 · 2-6 |  |
| **Tool(도구)** | LLM이 부를 수 있게 만들어 둔 함수<br>예: 사용량 조회, 문서 검색 | 6교시 · 2-6 |  |
| **Tool Calling(Function Calling, 도구 호출)** | LLM이 부를 함수와 넣을 값을 고르고, 실행은 우리 코드가 하는 방식 | 6교시 · 2-6 | [더 보기(영어)](https://ai.google.dev/gemini-api/docs/function-calling) |
| **예약 실행** | 정해진 시각에 컴퓨터가 코드를 알아서 실행하게 걸어 두는 것 | 2-6 |  |
| **인자** | 함수나 도구를 부를 때 넣는 값 | 6교시 · 2-6 |  |
| **%p(퍼센트포인트)** | 퍼센트 값끼리의 차이<br>85%와 87%의 차이는 2%p | 2-2 더 해 보기, 6교시 · 2-6 |  |

## 3일차: 딥러닝, RAG, 에이전트

| 말 | 뜻 | 처음 나오는 곳 | 더 보기 |
|---|---|---|---|
| **Forward(순전파)** | 입력을 신경망의 층에 차례로 통과시켜 답을 내는 일 | 1교시 · 3-1 |  |
| **신경망(Neural Network)** | 숫자를 받아 곱하고 더하고 활성화 함수를 거치는 층을 이어 붙인 모델 | 1교시 · 3-1 | [더 보기(영어)](https://playground.tensorflow.org/) |
| **딥러닝(Deep Learning)** | 층을 여러 겹 쌓은 신경망으로 배우는 방법 | 1교시 · 3-1 |  |
| **뉴런(Neuron)** | 입력마다 가중치를 곱해 더하고 활성화 함수를 거쳐 내보내는 계산 한 칸 | 1교시 · 3-1 |  |
| **층(Layer)** | 뉴런 여러 개를 나란히 둔 것 | 1교시 · 3-1 |  |
| **가중치(Weight)** | 입력 하나를 얼마나 크게 반영할지 정하는 숫자 | 1교시 · 3-1 |  |
| **편향(Bias)** | 곱해서 더한 뒤 마지막에 한 번 더하는 숫자 | 1교시 · 3-1 |  |
| **활성화 함수(Activation, ReLU)** | 층 사이에서 값을 한 번 바꿔 주는 단계<br>ReLU는 0보다 작으면 0으로 바꿈 | 1교시 · 3-1 |  |
| **손실(Loss)** | 예측이 정답과 얼마나 다른지 나타내는 숫자<br>작을수록 좋음 | 1교시 · 3-1 |  |
| **경사하강(Gradient Descent)** | 손실이 줄어드는 쪽으로 가중치를 조금씩 고치는 방법 | 1교시 · 3-1 | [더 보기](https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent?hl=ko) |
| **학습률(Learning rate)** | 가중치를 한 번에 얼마나 고칠지 정하는 걸음 크기 | 1교시 · 3-1 |  |
| **에포크(Epoch)** | 학습 데이터를 처음부터 끝까지 한 번 다 보는 것 | 1교시 · 3-1 |  |
| **LSTM** | 최근 값을 시간 순서대로 읽는 시계열용 신경망 | 1교시 · 3-1 |  |
| **미리 학습된 시계열 모델** | 여러 분야의 시계열을 많이 배워 두어, 새로 학습하지 않고 예측하는 모델 | 1교시 비교 장 · 3-1 정리 | [더 보기(영어)](https://research.google/blog/a-decoder-only-foundation-model-for-time-series-forecasting/) |
| **벡터(Vector)** | 숫자 여러 개를 순서대로 늘어놓은 것 | 2교시 · 3-2 |  |
| **임베딩(Embedding)** | 글이나 그림의 뜻을 벡터로 바꾸는 일, 또는 그 벡터 | 2교시 · 3-2 | [더 보기](https://developers.google.com/machine-learning/crash-course/embeddings?hl=ko) |
| **임베딩 모델(Embedding Model)** | 답을 쓰지 않고 글을 벡터로만 바꾸는 모델(예: bge-m3) | 2교시 · 3-2 | [더 보기(영어)](https://ollama.com/library/bge-m3) |
| **유사도(Similarity, 코사인 유사도)** | 두 글의 뜻이 얼마나 가까운지 나타낸 숫자<br>1에 가까울수록 비슷 | 2교시 · 3-2 |  |
| **Chunk(청크, 조각)** | 검색해서 꺼내 오려고 문서를 한 이야기씩 자른 덩어리 | 2교시 · 3-2 |  |
| **키워드 검색** | 같은 글자가 들어 있는지로 찾는 방법 | 2교시 · 3-2 |  |
| **하이브리드 검색** | 키워드 검색과 임베딩 검색을 함께 쓰는 것 | 2교시 · 3-2 |  |
| **벡터 DB(Vector DB)** | 벡터를 넣어 두고 가장 가까운 것을 찾아 주는 DB | 2교시 · 3-2 | [더 보기](https://aws.amazon.com/ko/what-is/vector-databases/) |
| **PostgreSQL · pgvector** | 널리 쓰는 무료 DB와, 거기에 벡터 저장·검색을 더하는 기능 | 2교시 · 3-2 | [더 보기(영어)](https://github.com/pgvector/pgvector) |
| **SQL** | DB에게 일을 시키는 말 | 2교시 · 3-2 |  |
| **인덱스(HNSW)** | 전부 보지 않고 빨리 찾게 미리 만들어 두는 목록<br>HNSW는 가까운 벡터끼리 길을 이어 두는 방식 | 2교시 · 3-2 |  |
| **S3 · 버킷** | AWS의 파일 보관 창고와, 그 안에 만드는 큰 보관함 | 2교시 · 3-2 |  |
| **boto3** | 파이썬에서 AWS에 일을 시킬 때 쓰는 라이브러리 | 2교시 · 3-2 |  |
| **CLIP류 모델** | 그림과 글을 서로 견줄 수 있게 벡터로 바꾸는 모델 | 2교시 · 3-2의 5절 |  |
| **RAG**(래그, 라그, 알에이지. 정해진 발음은 없음) | 질문과 비슷한 문서 조각을 찾아 LLM에게 보여 주고 답하게 하는 방법 | 3교시 · 3-3 | [더 보기](https://aws.amazon.com/ko/what-is/retrieval-augmented-generation/) |
| **파인튜닝(Fine-tuning)** | 이미 배운 모델을 내 자료로 조금 더 학습시키는 일 | 3교시 · 3-3 | [더 보기](https://www.ibm.com/kr-ko/think/topics/rag-vs-fine-tuning) |
| **에이전틱 RAG** | 에이전트가 필요할 때 스스로 문서를 검색해 답하는 방식 | 3교시 · 3-3 정리 |  |
| **에이전트** | 도구를 스스로 골라 여러 단계로 일을 끝내는 LLM 프로그램 | 4교시 · 3-4 (2-6에서 한 줄) | [더 보기](https://aws.amazon.com/ko/what-is/ai-agents/) |
| **docstring** | 함수가 무엇을 하는지 맨 앞에 적어 둔 글<br>LLM이 이것을 보고 도구를 고름 | 4교시 · 3-4 |  |
| **멀티에이전트(Multi-agent)** | 역할이 다른 에이전트 여럿이 나눠 일하는 방식 | 4교시 · 3-5 | [더 보기](https://docs.cloud.google.com/architecture/choose-design-pattern-agentic-ai-system?hl=ko) |
| **Orchestrator(오케스트레이터, 지휘자)** | 질문을 어느 전문가에게 보낼지 고르고 답을 모아 리포트를 쓰는 에이전트 | 4교시 · 3-5 |  |
| **라우팅(Routing)** | 질문을 누구에게 보낼지 고르는 일 | 4교시 · 3-5 |  |
| **Distillation(증류)** | 큰 모델(Teacher)의 답을 모아 작은 모델(Student)에게 가르치는 방법 | 6교시 · 3-6 | [더 보기](https://www.ibm.com/kr-ko/think/topics/knowledge-distillation) |
| **분류기(Classifier)** | 보기 중 하나를 고르는 모델 | 6교시 · 3-6 |  |
| **로지스틱 회귀** | 숫자에 가중치를 곱해 더한 값이 기준을 넘는지로 고르는 작은 분류기 | 6교시 · 3-6 |  |
| **TF-IDF** | 글자 묶음이 몇 번 나오는지 세고, 흔한 묶음은 덜 치는 방법<br>뜻은 모름 | 6교시 · 3-6 |  |
| **LoRA · 어댑터** | 원래 모델은 두고 덧붙인 작은 가중치만 학습하는 방법과, 그 가중치 파일 | 6교시 · 부록 장, 심화 문서 | [더 보기](https://huggingface.co/docs/transformers/ko/peft) |
| **Hugging Face** | 공개 모델과 학습 도구를 모아 둔 사이트 | 심화 문서 |  |
| **Colab** | 브라우저에서 쓰는 노트북<br>GPU를 제한된 만큼 무료로 빌려줌 | 6교시 · 부록 장, 심화 문서 | [더 보기](https://research.google.com/colaboratory/faq.html?hl=ko) |

## 4일차: 서비스 만들고 배포하기

| 말 | 뜻 | 처음 나오는 곳 | 더 보기 |
|---|---|---|---|
| **배포(Deploy)** | 내 노트북에서 돌던 것을 인터넷 주소로 누구나 열 수 있게 올리는 것 | 1교시 표지 |  |
| **프론트엔드 / 백엔드(Frontend / Backend)** | 눈에 보이는 화면 / 뒤에서 일하는 쪽(API와 DB) | 1교시 |  |
| **3계층 구조** | 서비스를 화면, API, 데이터·모델 세 칸으로 나눈 모양<br>식당의 홀, 주문 받는 직원, 주방과 같다 | 1교시 | [더 보기](https://www.ibm.com/kr-ko/think/topics/three-tier-architecture) |
| **DB (PostgreSQL)** | 표 모양 데이터를 넣어 두고 필요한 줄만 꺼내 주는 프로그램 | 1교시(3일차 노트북 3-2에도) |  |
| **포트** | 한 컴퓨터 안에서 프로그램마다 따로 쓰는 문 번호(화면 3000, DB 5432) | README 용어 표 |  |
| **환경변수(Environment Variable)** | 코드 밖에 두는 설정 값(키, 주소) | 1교시 | [더 보기](https://12factor.net/ko/config) |
| **볼륨** | 컨테이너를 꺼도 데이터가 남도록 따로 두는 저장 공간 | README 용어 표, 정리 가이드 3-1절 |  |
| **서버(Server)** | 요청을 받으면 답을 돌려주는 프로그램, 또는 그것이 켜진 컴퓨터 | 1교시 |  |
| **서버리스(Serverless)** | 요청이 올 때만 켜지고 쓴 만큼만 내는 방식<br>손님이 올 때만 불이 켜지는 가게 | 1교시 | [더 보기](https://aws.amazon.com/ko/serverless/) |
| **콜드 스타트** | 한동안 안 부른 서버리스가 다시 켜지느라 첫 요청이 느린 것<br>고장이 아니다 | README 용어 표 |  |
| **템플릿(Template)** | 미리 만들어 둔 완성품 틀<br>복사해서 필요한 곳만 바꾼다 | 1교시 |  |
| **커밋(Commit) / 푸시(Push)** | 바뀐 기록 하나를 남기는 것 / 그 기록을 GitHub로 보내는 것 | 2교시 | [더 보기](https://docs.github.com/ko/get-started/using-github/hello-world) |
| **도메인(Domain)** | 사이트의 인터넷 주소<br>Vercel이 `.vercel.app`으로 끝나는 주소를 하나 줌 | 2교시 |  |
| **오픈소스(Open Source)** | 코드가 공개되어 누구나 쓰고 고칠 수 있는 프로그램 | 5교시 |  |
| **Vercel** | GitHub의 코드를 가져가 화면과 API를 인터넷에 올려 주는 서비스 | 2교시 | [더 보기(영어)](https://vercel.com/docs) |
| **Next.js / npm** | 화면과 API를 한 묶음으로 만드는 도구 / 그 부품을 설치하고 실행하는 명령 | README 용어 표 |  |
| **Neon** | 인터넷에 있는 PostgreSQL<br>안 쓰면 멈추고 요청이 오면 켜진다 | 3교시 | [더 보기(영어)](https://neon.com/docs) |
| **ReAct** | 생각하고 도구를 부르고 결과를 보는 것을 답이 나올 때까지 되풀이하는 에이전트 방식 (Reasoning + Acting) | 5교시 | [더 보기(영어)](https://www.ibm.com/think/topics/react-agent) |
| **노력치(reasoning effort)** | LLM이 답하기 전에 얼마나 깊이 생각할지 정하는 값<br>높이면 느려지고 토큰을 더 씀 | 5교시 |  |
| **BYOK** | 서비스를 쓰는 사람이 자기 API 키를 넣어 쓰는 방식 (Bring Your Own Key) | 5교시 |  |
| **Redeploy** | 환경변수를 바꾼 뒤 다시 배포하는 것 | 3교시 |  |
| **Lambda** | 요청이 올 때만 프로그램을 켜 주는 AWS 서비스 | 4교시 | [더 보기](https://docs.aws.amazon.com/ko_kr/lambda/latest/dg/welcome.html) |
| **Dockerfile** | Docker 이미지를 조립하는 순서를 적은 파일 | 4교시 |  |
| **레지스트리(Registry)** | Docker 이미지를 올려 두는 보관소<br>AWS의 것이 ECR | 4교시 |  |
| **엔드포인트(Endpoint)** | 프로그램이나 API를 부르는 주소 | 4교시 |  |
| **ECR** | AWS의 Docker 이미지 보관소 | 4교시 |  |
| **함수 URL** | Lambda에 올린 프로그램 하나(함수)를 부르는 주소 | 4교시 |  |
| **Specs(스펙) / 스펙 기반 개발** | 무엇을 만들지 글(요구사항, 설계, 작업 목록)로 먼저 정하고 그대로 AI에게 시키는 방식 | 1교시 | [더 보기(영어)](https://kiro.dev/docs/specs/) |
| **바이브 코딩** | 글로 정하지 않고 AI에게 말로 바로 시켜 만드는 방식 | 1교시 |  |
| **EARS** | "언제 … 시스템은 ~해야 한다"처럼 요구사항을 쓰는 문장 틀 | 1교시 |  |
| **Powers** | MCP 연결과 사용 요령을 한 묶음으로 만든 Kiro 꾸러미 | 4교시(1일차에도) | [더 보기(영어)](https://kiro.dev/docs/powers/) |
| **프롬프트 인젝션(Prompt Injection)** | 입력 글로 LLM이 원래 지시를 벗어나게 하는 것 | 5교시 | [더 보기(영어)](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) |

## 5일차와 팀 프로젝트

| 말 | 뜻 | 처음 나오는 곳 | 더 보기 |
|---|---|---|---|
| **EMS (에너지 관리 시스템)** | 설비마다 전기를 언제, 얼마나 썼는지 적는 시스템<br>빵집으로 치면 오븐에 달린 전기 계량기 | 2교시·노트북 5-2 |  |
| **MES (생산 실행 시스템)** | 언제, 어느 설비가, 무엇을 몇 개 만들었는지 적는 시스템<br>빵집의 작업 일지<br>'제조 실행 시스템'이라고도 함 | 2교시·노트북 5-2 | [더 보기](https://www.ibm.com/kr-ko/think/topics/mes-system) |
| **ERP (전사 자원 관리)** | 회사의 돈·물건·사람을 한곳에서 적고 관리하는 시스템<br>빵집의 가게 장부 | 2교시·노트북 5-2 | [더 보기](https://www.ibm.com/kr-ko/think/topics/enterprise-resource-planning) |
| **제조 데이터 연계** | 따로 적힌 전력·생산·돈 기록을 설비와 날짜로 이어 붙이는 일 | 2교시·노트북 5-2 |  |
| **열쇠 (key)** | 두 표에서 짝이 되는 줄을 찾는 데 쓰는 칸<br>출석부와 성적표를 맞출 때의 학번 | 노트북 5-2의 2절 |  |
| **원가(Cost)** | 제품 하나를 만드는 데 든 돈 | 2교시·노트북 5-2 |  |
| **간접비 배부(Cost Allocation)** | 조명 전기료처럼 누구 몫인지 바로 못 가리는 돈을 규칙을 정해 나누는 일 | 2교시·노트북 5-2의 3절 |  |
| **공용 설비** | 조명·건조기처럼 한 제품만을 위해 돌지 않는 설비 | 노트북 5-2의 2절 |  |
| **대시보드(Dashboard)** | 여러 숫자와 그래프를 한 화면에 모은 것 | 3교시·예제 01 |  |
| **MCP 서버(MCP Server)** | 우리가 만든 도구를 AI에게 꽂아 주는 프로그램 | 4교시·예제 08 |  |
| **요구사항(Requirement)** | 무엇이 되어야 하는지 적은 한 줄 | 6교시 |  |
| **AI 어시스턴트(AI Assistant)** | 말로 물으면 도구를 골라 답하는 챗봇 | 4교시·예제 06 |  |
| **데모(Demo)** | 실제로 켜서 보여 주는 시연 | 6교시 |  |
| **대기 전력** | 설비가 일을 안 해도 켜져 있어 쓰는 전기 | 노트북 5-2의 3절 |  |
| **전표(Voucher)** | "언제, 무슨 명목으로, 얼마"를 적은 회계 기록 한 건 | 2교시·노트북 5-2의 4절 |  |
| **계정 / 적요** | 돈의 종류(예: 전력비) / 무슨 돈인지 적어 두는 메모 | 노트북 5-2의 4절 |  |
| **CSV** | 칸을 쉼표로 나눈 표 파일<br>엑셀로 열 수 있음 | 뜻풀이는 노트북 5-2의 4절 |  |
| **README** | 저장소 첫 화면에 보이는 설명 글<br>무엇이고 어떻게 켜는지 적음 | 6교시·프로젝트 안내 | [더 보기](https://docs.github.com/ko/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) |
| **AGENTS.md / CLAUDE.md** | AI 도구가 켤 때마다 먼저 읽는 규칙 글<br>우리 팀은 `AGENTS.md` 한 곳에만 적음 | 팀 프로젝트 | [더 보기(영어)](https://agents.md/) |
| **스킬(Skill)** | AI에게 "이 일은 이 순서로 한다"를 적어 둔 글<br>`/team-save`처럼 이름으로 부름 | 팀 프로젝트 | [더 보기(영어)](https://kiro.dev/docs/skills/) |
| **도커 컴포즈(Docker Compose)** | 도커로 켤 것들을 파일 하나(`compose.yaml`)에 적어 한 번에 켜는 방법 | 팀 프로젝트·배포와 서버 |  |
| **충돌 (CONFLICT)** | 같은 파일의 같은 곳을 둘이 고쳐, git이 어느 쪽을 남길지 묻는 것 | 프로젝트 안내 | [더 보기](https://docs.github.com/ko/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/resolving-a-merge-conflict-using-the-command-line) |
| **가동률** | 전체 시간 가운데 설비가 실제로 돌아간 시간의 비율 | 주제 10선 1번 |  |
| **플러그인 / Power(Kiro Power)** | 도구 연결과 일하는 요령을 묶어 한 번에 설치하는 것<br>Kiro에서는 Power라고 부름 | 주제 10선 9번, 예제 08 |  |
| **양품** | 불량이 아닌 정상 제품 | 선택 과제(이미지) |  |
| **사전학습 모델** | 많은 자료로 이미 배워 둔 모델<br>받아서 내 일에 맞게 조금만 더 가르쳐 씀 | 선택 과제(이미지) |  |
| **혼동 행렬** | 실제와 모델의 답이 맞은 수, 틀린 수를 네 칸에 나눠 세어 놓은 표 | 선택 과제(이미지) | [더 보기](https://developers.google.com/machine-learning/crash-course/classification/thresholding?hl=ko) |
