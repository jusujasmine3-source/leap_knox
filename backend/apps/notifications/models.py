from django.db import models
from django.db.models import Value
from django.db.models.functions import Now
from apps.accounts.models import User


class Notification(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(
        User,
        db_column="user_id",
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    title = models.TextField()
    message = models.TextField()
    notification_type = models.TextField(null=True, blank=True)
    is_read = models.BooleanField(null=True, blank=True, db_default=Value(False))
    created_at = models.DateTimeField(null=True, db_default=Now())

    class Meta:
        managed = False
        db_table = "notifications"
