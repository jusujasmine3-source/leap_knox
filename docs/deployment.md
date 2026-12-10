# Deployment

Set all secrets through environment variables. Use PostgreSQL in production and configure `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, PostgreSQL credentials, and frontend API URLs.

Run migrations before startup:

```powers
python -m django migrate
python -m django collectstatic --noinput
```

Use HTTPS and configure private report document storage outside public static/media serving. A production reverse proxy or object storage must enforce document ownership and authentication.
