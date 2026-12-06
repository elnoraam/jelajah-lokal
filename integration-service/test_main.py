from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient
import httpx

import main


class NearbyTest(TestCase):
    def setUp(self):
        main.cache.clear()
        self.api = TestClient(main.app)
        self.env = patch.dict("os.environ", {
            "JELAJAHLOKAL_API_URL": "https://local.test/api",
            "DONORKITA_API_URL": "https://donor.test/api",
            "DONORKITA_API_KEY": "fake-key-for-test",
            "DONORKITA_MOCK": "false",
        })
        self.env.start()
        self.addCleanup(self.env.stop)

    def transport(self, missing_destination=False, donor_down=False):
        def handle(request):
            if request.url.host == "local.test":
                self.assertEqual(request.url.path, "/api/destinations/1")
                self.assertNotIn("x-api-key", request.headers)
                if missing_destination:
                    return httpx.Response(404)
                return httpx.Response(200, json={"data": {"lat": -6.9497, "lon": 107.5375}})
            self.assertEqual(request.url.path, "/api/donation-events")
            self.assertEqual(request.headers["x-api-key"], "fake-key-for-test")
            self.assertEqual(dict(request.url.params), {
                "lat": "-6.9497", "lon": "107.5375", "radius_m": "3000", "limit": "20",
            })
            if donor_down:
                return httpx.Response(503)
            return httpx.Response(200, json={
                "data": [{"id": "evt_1", "name": "Kegiatan uji", "distance_m": 800}],
                "meta": {"source": "mock", "total": 1},
            })
        return httpx.Client(transport=httpx.MockTransport(handle))

    def test_server_calls_donor_with_destination_coordinates(self):
        with patch.object(main.httpx, "Client", return_value=self.transport()):
            response = self.api.get("/api/nearby/1")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["data"][0]["id"], "evt_1")
        self.assertEqual(response.json()["meta"]["source"], "mock")
        self.assertNotIn("fake-key-for-test", response.text)

    def test_fallback_after_cache_ttl(self):
        ready = self.transport()
        down = self.transport(donor_down=True)
        with patch.object(main.httpx, "Client", side_effect=[ready, down]):
            self.assertEqual(self.api.get("/api/nearby/1").status_code, 200)
            at, result = main.cache[1]
            main.cache[1] = (at - main.CACHE_TTL_SECONDS - 1, result)
            response = self.api.get("/api/nearby/1")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["meta"]["stale"])

    def test_donor_unavailable_without_cache(self):
        with patch.object(main.httpx, "Client", return_value=self.transport(donor_down=True)):
            response = self.api.get("/api/nearby/1")
        self.assertEqual(response.status_code, 503)
        self.assertIn("donorkita", response.json()["error"]["message"])

    def test_unknown_destination_returns_404(self):
        with patch.object(main.httpx, "Client", return_value=self.transport(missing_destination=True)):
            response = self.api.get("/api/nearby/1")
        self.assertEqual(response.status_code, 404)
