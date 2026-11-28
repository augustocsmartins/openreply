# Deploy OpenReply on Dokploy

The production `docker-compose.yml` runs the web app, DM worker, and cron scheduler from the same GitHub Container Registry image. All three join the shared `dokploy-network` and a project-specific network named `ip6net`.

## Publish an image

GitHub Actions runs type checking, lint and tests. After those checks pass on `main`, it builds the Docker image and publishes it to `ghcr.io/<owner>/<repository>` with the version tag, `latest`, and the full commit SHA. The workflow uses the repository's built-in `GITHUB_TOKEN`.

The first version is `v1.0.0`. Later builds increment the patch version by default. Include `#minor` or `#major` in the commit message to increment that component instead. Once the image is published, the workflow pushes a matching Git tag for Dokploy.

## Configure Dokploy

1. Create or reuse PostgreSQL and Redis services reachable by the Compose deployment. Copy their connection URLs.
2. Create a **Docker Compose** service linked to your GitHub repository and point it to `docker-compose.yml`.
3. In **Environment**, set the app values from `.env.example`, using your production `DATABASE_URL`, `REDIS_URL`, and public HTTPS `NEXTAUTH_URL`. Use the same `APP_IMAGE` reported in the workflow summary, for example `ghcr.io/<owner>/<repository>:latest`.
4. If the package is private, add its GHCR credentials in Dokploy. Enable **Pull Images** and set **Auto Deploy** to **On Tag**.
5. Assign the domain to the `web` service on container port `3000`. Deploy and check that `/api/health` reports a healthy database, Redis, and worker.

The web service runs `prisma migrate deploy` before starting Next.js. The worker and cron wait for the web server to start. Cron calls the internal web endpoint and uses `CRON_SECRET`, with `NEXTAUTH_SECRET` as a fallback.

The IPv6 subnet defaults to `fd00:c16a:fabf::/80` with gateway `fd00:c16a:fabf::1`. If that range is already allocated on the host, set both `OPENREPLY_IPV6_SUBNET` and `OPENREPLY_IPV6_GATEWAY` to a free range and its gateway. To pin a specific application version, set `APP_IMAGE` to its immutable version tag and redeploy.

See [the setup guide](setup.md) for email configuration and connecting an Instagram provider.
