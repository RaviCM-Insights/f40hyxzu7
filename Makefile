.PHONY: api web test lint migrate

api:
	cd apps/api && uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

web:
	cd apps/web && npm run dev

migrate:
	cd apps/api && alembic upgrade head

test:
	cd apps/api && pytest
	cd apps/web && npm run typecheck

lint:
	cd apps/api && ruff check .
	cd apps/web && npm run lint

