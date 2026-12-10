from django.db import models
from django.db.models import Value
from django.db.models.functions import Now


class Organisation(models.Model):
    id = models.BigAutoField(primary_key=True)
    organisation_name = models.TextField()
    industry = models.TextField(null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    city = models.TextField(null=True, blank=True)
    country = models.TextField(null=True, blank=True, db_default=Value("Sierra Leone"))
    email = models.TextField(null=True, blank=True)
    phone = models.TextField(null=True, blank=True)
    website = models.TextField(null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    status = models.TextField(null=True, blank=True, db_default=Value("active"))
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "organisations"

    def __str__(self):
        return self.organisation_name
