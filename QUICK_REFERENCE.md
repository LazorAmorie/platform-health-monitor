# Quick Reference

## Database

```bash
cd server/db
psql -U monitor -d platform_health -f schema.sql
```

## Start Commands

```bash
npm run server
npm run dashboard
npm run example
npm run dev
```

## Local URLs

- Server: `http://localhost:4000`
- Dashboard: `http://localhost:3000`
- Example app: `http://localhost:5000`

## Useful Checks

```bash
curl http://localhost:4000/health
curl http://localhost:4000/services
curl http://localhost:4000/metrics
curl http://localhost:5000/api/hello
```
