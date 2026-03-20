const express = require("express");
const multer  = require("multer");
const cors    = require("cors");
const path    = require("path");
const fs      = require("fs");

const app  = express();
const PORT = 5000;

// CORS — React frontend se connect hone dega
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// Uploaded files publicly accessible banao
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── Multer Storage Setup ──
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "uploads"));
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext    = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + unique + ext);
  },
});

// ── File Filter — sirf allowed types ──
const fileFilter = (req, file, cb) => {
  const allowed = [
    "image/jpeg", "image/png", "image/gif",
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "video/mp4", "video/webm",
    "audio/mpeg", "audio/wav",
  ];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("File type not allowed"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
});

// ── Upload Route ──
app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  res.json({
    message:  "File uploaded successfully",
    filename: req.file.filename,
    url:      `http://localhost:${PORT}/uploads/${req.file.filename}`,
    size:     req.file.size,
    mimetype: req.file.mimetype,
  });
});

// ── Get All Uploaded Files ──
app.get("/api/files", (req, res) => {
  const uploadsDir = path.join(__dirname, "uploads");
  fs.readdir(uploadsDir, (err, files) => {
    if (err) return res.status(500).json({ error: "Could not read files" });
    const fileList = files.map(f => ({
      filename: f,
      url: `http://localhost:${PORT}/uploads/${f}`,
    }));
    res.json(fileList);
  });
});

// ── Delete File ──
app.delete("/api/files/:filename", (req, res) => {
  const filePath = path.join(__dirname, "uploads", req.params.filename);
  fs.unlink(filePath, (err) => {
    if (err) return res.status(404).json({ error: "File not found" });
    res.json({ message: "File deleted successfully" });
  });
});

// ── Error Handler ──
app.use((err, req, res, next) => {
  res.status(400).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});