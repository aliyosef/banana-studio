// PM2 process list for a Banana Studio deployment
// - banana-api: the NestJS backend (built to dist/ via SWC)
// - banana-web is started separately with `pm2 serve` (SPA static) in the deploy script.
module.exports = {
  apps: [
    {
      name: 'banana-api',
      cwd: '/srv/banana-studio/api',
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '600M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
