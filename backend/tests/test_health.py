from starlette.testclient import TestClient

from app.main import create_app, noop_lifespan


def test_health_without_external_lifespan() -> None:
    app = create_app(noop_lifespan)
    with TestClient(app) as client:
        r = client.get("/health")
        assert r.status_code == 200
        assert r.json() == {"status": "ok"}
