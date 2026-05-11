module.exports = {
  apps: [
    {
      name: 'smaple-node-broke',
      cwd: __dirname,
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: ['dist', '.env'],
      ignore_watch: ['node_modules', '.git', 'logs',],
      watch_delay: 1000,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
      },
     env_production: {
  NODE_ENV: 'production',
  PORT: 3000,
  PATH: '/usr/local/bin:/usr/bin:/bin',
},
    },
  ],
};
