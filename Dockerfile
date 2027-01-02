FROM node:22-bookworm-slim
WORKDIR /app
COPY public ./public
COPY backend ./backend
RUN mkdir /data && chown node:node /data
USER node
ENV PORT=8080 SESSION_DB=/data/sessions.sqlite
EXPOSE 8080
CMD ["node","backend/server.mjs"]
