# The web app as static files served by nginx (see README, Deploy).
#
#   docker build \
#     --build-arg VITE_GATEKEEPER_URL=https://<gatekeeper-host> \
#     --build-arg VITE_CLIENT_ID=mybudget-web \
#     --build-arg VITE_API_URL=https://<api-host> \
#     -t mybudget-ui .
#
# The settings end up in the browser bundle (they are not secrets) and in the
# Content-Security-Policy, so each environment builds its own image.

# Build: install the exact versions from package-lock.json and build into dist/.
FROM node:26-alpine AS build
WORKDIR /app
# Dependencies first, so they stay cached while only the code changes.
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_GATEKEEPER_URL
ARG VITE_CLIENT_ID
ARG VITE_API_URL
# Fail the build, not the app at startup, when a setting is missing.
RUN (test -n "$VITE_GATEKEEPER_URL" || (echo "Missing build argument VITE_GATEKEEPER_URL" && exit 1)) \
    && (test -n "$VITE_CLIENT_ID" || (echo "Missing build argument VITE_CLIENT_ID" && exit 1)) \
    && (test -n "$VITE_API_URL" || (echo "Missing build argument VITE_API_URL" && exit 1)) \
    && npm run build

# Serve: nginx's official unprivileged image (runs as a non-root user, listens on 8080).
FROM nginxinc/nginx-unprivileged:stable-alpine
ARG VITE_GATEKEEPER_URL
ARG VITE_API_URL
# Read by nginx's template step at startup: the CSP allows calls to these two origins only.
ENV GATEKEEPER_URL=${VITE_GATEKEEPER_URL}
ENV API_URL=${VITE_API_URL}
# Only these two are replaced in the template; nginx's own $variables stay as they are.
ENV NGINX_ENVSUBST_FILTER=^(GATEKEEPER_URL|API_URL)$
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
