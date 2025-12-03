
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;
const DB_FILE = path.join(__dirname, 'db.json');

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Allow large payloads for base64 images

// Initialize Database File if not exists
if (!fs.existsSync(DB_FILE)) {
  const initialData = {
    profile: null,
    path: null,
    mistakes: [],
    worksheets: [],
    gradedSubmissions: [],
    llmConfig: null
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
  console.log('Database initialized.');
}

// --- API Endpoints ---

// Get All Data (for app initialization)
app.get('/api/all', (req, res) => {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    res.json(JSON.parse(data));
  } catch (err) {
    console.error('Read Error:', err);
    res.status(500).json({ error: 'Failed to read database' });
  }
});

// Generic Save Endpoint
// Body: { key: 'profile' | 'mistakes' | ..., data: any }
app.post('/api/save', (req, res) => {
  try {
    const { key, data } = req.body;
    if (!key) return res.status(400).json({ error: 'Missing key' });

    // Read current DB
    const dbData = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    
    // Update specific key
    dbData[key] = data;
    
    // Write back
    fs.writeFileSync(DB_FILE, JSON.stringify(dbData, null, 2));
    
    res.json({ success: true });
  } catch (err) {
    console.error('Write Error:', err);
    res.status(500).json({ error: 'Failed to save data' });
  }
});

app.listen(PORT, () => {
  console.log(`Future Mathematician Backend running at http://localhost:${PORT}`);
});
