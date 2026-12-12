"""Synthetic read-only benchmark. Run only on a disposable instance."""

from locust import HttpUser, between, task


class Portal(HttpUser):
    wait_time = between(0.1, 0.3)

    @task(4)
    def state(self):
        self.client.get("/state", timeout=10)

    @task
    def ready(self):
        self.client.get("/ready", timeout=10)
