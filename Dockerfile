FROM python:3.13-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends tzdata \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --uid 10001 --home-dir /app --shell /usr/sbin/nologin watchdock \
 && mkdir /data && chown watchdock /data

ENV PYTHONUNBUFFERED=1 \
    WATCHDOCK_HOST=0.0.0.0 \
    WATCHDOCK_PORT=8787 \
    WATCHDOCK_DATA=/data \
    WATCHDOCK_REQUIRE_SECRET_KEY=1 \
    TZ=Europe/Berlin

WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py gunicorn.conf.py ./
COPY bin/ bin/
COPY watchdock/ watchdock/
COPY static/ static/
COPY plugins/ plugins/

USER watchdock
VOLUME /data
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python -c "import os,urllib.request as u;p=os.environ.get('WATCHDOCK_PORT') or '8787';u.urlopen(u.Request(f'http://127.0.0.1:{p}/login',headers={'Host':f'127.0.0.1:{p}'}),timeout=4)"
CMD ["python", "app.py"]
