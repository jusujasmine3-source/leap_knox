# Database Architecture

The database architecture is PostgreSQL/Supabase-oriented. Django owns only the framework/custom authentication migration layer needed for local and deployed operation. Protected domain tables are externally owned and represented by unmanaged ORM models.

No schema reset or destructive migration is configured or approved.
