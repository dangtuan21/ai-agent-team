FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/

ENV PYTHONPATH=src

EXPOSE 5040

CMD ["uvicorn", "api:app", "--host", "0.0.0.0", "--port", "5040"]
