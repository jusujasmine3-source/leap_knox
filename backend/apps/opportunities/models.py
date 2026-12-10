from django.db import models
from django.db.models import Value
from django.db.models.functions import Now
from apps.organizations.models import Organisation


class Opportunity(models.Model):
    id = models.BigAutoField(primary_key=True)
    organisation = models.ForeignKey(
        Organisation,
        db_column="organisation_id",
        on_delete=models.DO_NOTHING,
        related_name="internships",
    )
    title = models.TextField()
    description = models.TextField(null=True, blank=True)
    requirements = models.TextField(null=True, blank=True)
    location = models.TextField(null=True, blank=True)
    available_positions = models.IntegerField(null=True, blank=True, db_default=Value(1))
    application_deadline = models.DateField(null=True, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    status = models.TextField(null=True, blank=True, db_default=Value("open"))
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "internships"

    @property
    def positions(self):
        return self.available_positions

    @property
    def deadline(self):
        return self.application_deadline

    @property
    def organization(self):
        return self.organisation

    def clean(self):
        if self.available_positions is not None and self.available_positions < 0:
            raise ValueError("Available positions cannot be negative.")
        if self.start_date and self.end_date and self.end_date <= self.start_date:
            raise ValueError("Internship end date must be after its start date.")
        if self.application_deadline and self.start_date and self.application_deadline > self.start_date:
            raise ValueError("Application deadline cannot be after the internship starts.")
