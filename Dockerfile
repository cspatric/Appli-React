# The built application, and something to serve it with.
#
# Two stages, and the second is almost empty on purpose: a React build is a
# directory of static files, and the image that carries it needs Node no more
# than a photograph needs the camera. The build stage is ~400 MB; what ships is
# nginx plus a few hundred kilobytes of assets.
#
# Nothing here talks to the API. The edge (Caddy, in the backend's compose)
# decides which requests are the API's and which are this: same origin for the
# browser, which is what keeps the session cookie and the CSRF token behaving
# exactly as they do with Vite's proxy in development.

# --- Build -------------------------------------------------------------------

FROM node:22-alpine AS build

WORKDIR /app

# The lockfile alone first, so editing a component does not reinstall
# node_modules. `npm ci` rather than `install`: it installs exactly what the
# lockfile pins, which is the difference between a reproducible image and a
# hopeful one.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# `tsc -b && vite build` -- the typecheck is part of the build here on purpose.
# An image that compiles with a type error is an image that shipped a bug the
# repository already knew about.
RUN npm run build

# --- Serve -------------------------------------------------------------------

FROM nginx:1.27-alpine AS serve

# Single-page application: every path that is not a file has to return
# `index.html`, or a reload on /gerar is a 404 from nginx rather than a route in
# the app. That, and the cache headers, are the whole of the config.
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

# nginx's own image already drops to an unprivileged worker; this is the master
# process, which needs to bind the port.
EXPOSE 80

# `127.0.0.1`, not `localhost`. Busybox resolves the name to `::1` first and
# nginx listens on IPv4 only, so the hostname form fails with "connection
# refused" against a server that is answering perfectly well on the published
# port -- a container marked unhealthy, and `depends_on: service_healthy`
# refusing to start anything behind it, over a name lookup.
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
