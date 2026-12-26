import express from "express";

// Main express app
const app = express();
app.use(express.json());
app.use(express.urlencoded({extended: true}));

// A hello route
app.get('/api/hello', (req, res) => {
    res.json({ message: 'Hello from Express!' });
});

// Root route
app.get('/', (req, res) => {
    res.send('Server is running');
});

// 404 fallback route
app.use((req, res) => {
    res.status(404).json({error: 'Not found'});
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
})