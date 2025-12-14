const express = require('express');
const upload = require('../middleware/multer.config.js');
const ocrController = require('../controller/ocr.controller.js');
const route = express.Router();

route.post("/add", upload.single('image'), ocrController.add);
route.post("/extract-text-from-pdf", upload.single('pdf'), ocrController.extractTextFromPdf);
route.post('/sendPdfBlob' , ocrController.accessTheBlobfile)

module.exports = route;
