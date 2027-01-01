# Safe Database Migrations in Production

When deploying to production environments like AWS, Vercel, or other remote servers, **NEVER** use `npx prisma db push`. This command is designed for rapid local prototyping and will aggressively drop tables to match the schema, resulting in complete data loss (including users, licenses, and configurations) if it encounters a structural change it cannot automatically resolve.

`npm run build` updates the database through `scripts/deploy-database.ts`. The server never changes the schema when it starts; it only logs an error if tables or columns are missing.

## The rule: a deploy never loses customer data

Before touching the database, the build checks every file in `prisma/migrations` and **stops, changing nothing,** if one of them:
- deletes, renames or empties a table or column, or deletes or overwrites rows
- changes the type of an existing column
- adds a mandatory (`NOT NULL`) column without a default value

Only additions pass: new tables, new columns (optional or with a default), indexes and foreign keys.

If a change like that is truly needed, first release a version that no longer uses the old column, and copy its data to the new one. Then, **only with the product owner's approval and a fresh backup**, add this line to that `migration.sql`:
```sql
-- data-loss-approved: <who approved it, and why>
```

## Databases that already exist

Databases created before migrations were added have no migration history. The first build on each one handles this automatically:
1. It compares the database with `0_init` (`prisma/migrations/0_init/schema.prisma`, never edit this file).
2. If tables or columns are missing, it adds them. If anything would have to be removed or changed, it stops, lists the differences and changes nothing.
3. It records `0_init` as applied and continues.

Take a database backup or RDS snapshot before this first deploy.

## The Production Workflow

To safely upgrade a production database, you must use Prisma Migrations.

### 1. Generate the Migration Locally
When you make a change to `prisma/schema.prisma` on your local machine:
```bash
npx prisma migrate dev --name <describe_your_change>
```
*Note: This command requires a "shadow database" to calculate diffs. If your local DB user lacks permissions to create databases, you can point a `SHADOW_DATABASE_URL` in your `.env` to a secondary empty DB, or generate the migration against a local Docker SQLite/MySQL container before pushing code.*

This command creates a folder in `prisma/migrations/` containing the exact `.sql` script representing your changes.

### 2. Commit to Version Control
Commit the new `prisma/migrations` folder to GitHub. This is the source of truth for your database's evolution.

### 3. Deploy to Production
During your CD/CI pipeline (e.g., GitHub Actions, AWS CodeBuild) or when SSH'd into the production server, run the deploy command:
```bash
npx tsx scripts/deploy-database.ts
```
**Why this is safe:**
- It refuses migrations that could lose data (see the rule above).
- It **only** runs SQL files from the `prisma/migrations` folder that have not yet been executed against the target DB.
- It maintains a `_prisma_migrations` table in your production DB to strictly track history.

### Keep migrations compatible with the running version
The build applies migrations while the previous version is still serving users. Add new columns as optional or with a default. Remove a column only in a later release, once no running version uses it.

### What if a change *must* drop data?
If you are changing a column type (like `VarBinary(512)` to `LongBlob`) and Prisma flags it as destructive:
1. Prisma will ask for confirmation during `npx prisma migrate dev`.
2. The generated `.sql` file will contain a `DROP COLUMN` and `ADD COLUMN`.
3. **Before committing**, manually edit that generated `migration.sql` file. Write standard SQL to create the new column, copy the data from the old column, and then drop the old column.
4. Add the approval line described in the rule above, otherwise the build stops. Then commit and deploy.

## Quick Reference
- **Local Dev:** `npx prisma db push` (Only if you don't care about the local data).
- **After a schema change, on your local database only:** `npx prisma migrate dev` (Creates the SQL history).
- **Staging/Prod Deploy:** `npx tsx scripts/deploy-database.ts` (Checks for data loss, then runs the history).
