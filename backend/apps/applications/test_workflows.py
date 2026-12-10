from django.test import SimpleTestCase
from .views import ApplicationCreateSerializer, ApplicationReviewSerializer


class ApplicationContractTests(SimpleTestCase):
    def test_create_contract_accepts_decimal_bigint_ids(self):
        serializer = ApplicationCreateSerializer(data={
            "internship_id": "9223372036854775807",
            "cover_letter": "A sufficiently detailed application letter.",
        })
        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(
            serializer.validated_data["internship_id"],
            9223372036854775807,
        )

    def test_create_contract_rejects_uuid_ids_and_short_letters(self):
        serializer = ApplicationCreateSerializer(data={
            "internship_id": "aa59f052-b11f-4fdb-bcbf-2955b96f",
            "cover_letter": "short",
        })
        self.assertFalse(serializer.is_valid())
        self.assertIn("internship_id", serializer.errors)
        self.assertIn("cover_letter", serializer.errors)

    def test_review_contract_only_accepts_supported_decisions(self):
        serializer = ApplicationReviewSerializer(data={"decision": "approved"})
        self.assertTrue(serializer.is_valid(), serializer.errors)
        invalid = ApplicationReviewSerializer(data={"decision": "accepted"})
        self.assertFalse(invalid.is_valid())
