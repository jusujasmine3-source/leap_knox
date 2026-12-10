from django.test import SimpleTestCase

from apps.accounts.database_safety import is_local_database_host


class DatabaseSafetyTests(SimpleTestCase):
    def test_only_exact_ipv4_loopback_is_allowed(self):
        self.assertTrue(is_local_database_host("127.0.0.1"))

        for host in (
            "localhost",
            "::1",
            "192.168.1.10",
            "db.example.com",
            "project.supabase.co",
            " 127.0.0.1",
        ):
            with self.subTest(host=host):
                self.assertFalse(is_local_database_host(host))
