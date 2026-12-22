require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const db = require('./db');
const fs = require('fs');
const path = require('path');

const { authenticate, authorizeAdmin } = require('./middleware/auth');

const app = express();
const port = process.env.PORT || 3001;

app.use(cors({
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(bodyParser.json());

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

app.use((req, res, next) => {
    if (req.path === '/') {
        return res.redirect('/login.html');
    }
    next();
});

const apiV1Routes = require('./routes/api');
app.use('/api/v1', apiV1Routes);

app.use(express.static(path.join(__dirname, '../frontend')));

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
    console.log('Server started successfully');
});

const cleanupOldBackups = require('./cleanup_backups');

// Hàm tạo backup database
function createDatabaseBackup() {
    const backupPath = `./database.db.backup.${Date.now()}`;
    fs.copyFile('./database.db', backupPath, (err) => {
        if (err) {
            console.error('Error creating database backup:', err.message);
        } else {
            console.log(`Database backup created: ${backupPath}`);
            cleanupOldBackups(1);
        }
    });
}

// Hàm xử lý shutdown graceful
function gracefulShutdown() {
    console.log('Received shutdown signal, creating database backup and closing connections...');
    
    createDatabaseBackup();
    
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed.');
        }
        
        server.close(() => {
            console.log('Server closed.');
            process.exit(0);
        });
    });
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
process.on('SIGUSR2', gracefulShutdown);

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    gracefulShutdown();
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    gracefulShutdown();
});