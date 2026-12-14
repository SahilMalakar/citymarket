module.exports = {
  apps: [
    {
      name: "citymarket",
      script: "./env.sh",
      args: "node dist/server.js",
      interpreter: "none",
      env: { NODE_ENV: "production" },
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
    },
  ],
};
