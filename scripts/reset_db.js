const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '..', 'data');
const files = ['database.db', 'database_vuln.db'];

console.log('Resetting databases...');

if (fs.existsSync(DB_DIR)) {
    files.forEach(file => {
        const filePath = path.join(DB_DIR, file);
        if (fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
                console.log(`Deleted: ${file}`);
            } catch (err) {
                console.error(`Error deleting ${file}:`, err.message);
            }
        } else {
            console.log(`Skipped (not found): ${file}`);
        }
    });
    console.log('Databases cleared. They will be recreated on next server start.');
} else {
    console.log('Data directory not found. Nothing to reset.');
}
