"""PostgreSQL + pgvector 로 벡터 저장·검색.

    cd day3 && docker compose up -d      # 처음 한 번 (PostgreSQL + pgvector, S3 흉내 Floci)

    from common.vectordb import connect, reset_table, insert_chunks, search
    conn = connect()
    reset_table(conn)
    insert_chunks(conn, chunks, vectors)
    search(conn, query_vector, k=3)

접속 정보는 환경변수 PG_DSN 으로 바꿀 수 있습니다(4일차 Neon 등).
"""
from __future__ import annotations

import os

import numpy as np

PG_DSN = os.environ.get("PG_DSN", "postgresql://lab:lab@localhost:5433/lab")
TABLE = "doc_chunks"


def connect(dsn: str = PG_DSN):
    import psycopg
    from pgvector.psycopg import register_vector

    try:
        conn = psycopg.connect(dsn, autocommit=True, connect_timeout=5)
    except psycopg.OperationalError as e:
        raise RuntimeError(
            "PostgreSQL에 연결할 수 없습니다. labs/day3 폴더에서 `docker compose up -d` 를 실행했는지 확인하세요."
        ) from e
    conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
    register_vector(conn)
    return conn


def reset_table(conn, dim: int = 1024) -> None:
    conn.execute(f"DROP TABLE IF EXISTS {TABLE}")
    conn.execute(f"""CREATE TABLE {TABLE} (
        id SERIAL PRIMARY KEY, source TEXT, title TEXT, text TEXT, embedding vector({dim}))""")


def insert_chunks(conn, chunks: list[dict], vectors: np.ndarray) -> None:
    with conn.cursor() as cur:
        cur.executemany(
            f"INSERT INTO {TABLE} (source, title, text, embedding) VALUES (%s, %s, %s, %s)",
            [(c["source"], c["title"], c["text"], v) for c, v in zip(chunks, vectors)],
        )


def search(conn, query_vector: np.ndarray, k: int = 3) -> list[dict]:
    """코사인 거리(<=>)가 가까운 순서로 k개. score는 유사도(1 - 거리).

    이 표에는 인덱스가 없어 모든 행과 거리를 계산한다(정확한 검색). 수업 문서(수십 조각)에는 이게 가장 빠르고 정확하다.
    조각이 수만 개를 넘어 느려지면 인덱스를 만든다:
        CREATE INDEX ON doc_chunks USING hnsw (embedding vector_cosine_ops);
    """
    if conn.execute("SELECT to_regclass(%s)", (TABLE,)).fetchone()[0] is None:
        raise RuntimeError("벡터 DB에 문서가 아직 없습니다. 노트북 3-3을 1절 '문서 넣기' 셀까지 실행한 뒤 다시 하세요.")
    rows = conn.execute(
        f"""SELECT source, title, text, 1 - (embedding <=> %s) AS score
            FROM {TABLE} ORDER BY embedding <=> %s LIMIT %s""",
        (query_vector, query_vector, k),
    ).fetchall()
    return [{"source": r[0], "title": r[1], "text": r[2], "score": round(float(r[3]), 3)} for r in rows]
