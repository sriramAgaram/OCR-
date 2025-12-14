const env = require('dotenv').config();
const path = require('path');
const tesseract = require('tesseract.js');
const fs = require('fs');
const pdf = require('pdf-parse');

exports.add = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                status: false,
                message: 'No file uploaded. Please send an image file with field name "image".'
            });
        }

        const imagePath = path.resolve(req.file.path)
        const result = await tesseract.recognize(imagePath, 'eng');
        const extractedText = result.data.text;
        const confidence = result.data.confidence;

        return res.status(200).json({
            status: true,
            text: extractedText,
            confidence: confidence,
            message: 'OCR completed successfully'
        });

    } catch (error) {
        console.error('Error from add controller:', error.message)
        res.status(500).json({
            status: false,
            message: 'Error processing image: ' + error.message
        });
    }
}


exports.extractTextFromPdf = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                status: false,
                message: 'No file uploaded. Please send a PDF file with field name "pdf".'
            });
        }

        const dataBuffer = fs.readFileSync(req.file.path);
        const data = await pdf(dataBuffer);

        fs.unlinkSync(req.file.path); // Clean up the uploaded file

        return res.status(200).json({
            status: true,
            text: data.text,
            message: 'PDF parsed successfully'
        });

    } catch (error) {
        console.error('Error from extractTextFromPdf controller:', error.message)
        res.status(500).json({
            status: false,
            message: 'Error processing PDF: ' + error.message
        });
    }
}


exports.accessTheBlobfile = () => {
    try {
        console.log('respose')
    } catch (error) {
        console.log(error)
    }
}
