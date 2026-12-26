// ecosystem.config.js
export default {
  apps: [
    {
      name: 'reaper-xmd',
      script: 'index.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '600M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      // Auto restart on crash
      autorestart: true,
      // Maximum number of restarts
      max_restarts: 100,
      // Time between restarts
      min_uptime: '10s',
      // Restart delay
      restart_delay: 5000,
      // Kill timeout
      kill_timeout: 5000,
      // Listen for changes
      watch: false,
      // Ignore these files
      ignore_watch: ['node_modules', 'data', 'session', 'temp', 'logs'],
      // Merge logs
      merge_logs: true,
      // Instance variables
      instance_var: 'INSTANCE_ID',
      // Graceful shutdown
      shutdown_with_message: true,
    }
  ]
};