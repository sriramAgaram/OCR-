const { ChatOllama } = require("@langchain/ollama");
const express = require("express");
const ocr = require('./routes/ocr.route.js');
const app = express();
const { PDFParse, VerbosityLevel, PasswordException } = require('pdf-parse')
const pdf = require("pdf-parse");
const api = process.env.GOOGLE_API_KEY
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({});



const Port = 8000;
const fs = require('fs');

const env = require('dotenv').config()

// Use JSON parsing only for non-multipart requests
app.use(express.json({ type: 'application/json' }))
app.use('/api', ocr)



// const ai = new ChatOllama({
//     model: process.env.model,
//     baseUrl: process.env.baseUrl
// });

// async function run() {
//     const response = await ai.invoke('Explain the react hooks')
//     console.log(`Response from ${ai.model}: ${response.content}`);
// }

// run();

// async function pdfParse() {
//     const dataBuffer = fs.createReadStream('uploads/canara_epassbook_2025-12-04 06_50_48.727108.pdf');
//     dataBuffer.pipe(process.stdout)
//     const buffer = new PDFParse({ data: dataBuffer });
//     const result = await buffer.getText();
//     console.log(result.text)
// }

// pdfParse();


// const extractPassword = async (data, password) => {
//     try {
//         const dataBuffer = await fs.readFileSync(data);
//         const parser = new PDFParse({ data: dataBuffer, password, verbosity: VerbosityLevel.WARNINGS });
//         const text = await parser.getText();
//         console.log('Password is correct')
//         console.log(text.text)
//         return { status: true, message: 'data is extracted' }
//     } catch (error) {
//         if (error instanceof PasswordException) {
//             console.error('Password must be 123456\n', error);
//         } else {
//             throw error;
//         }
//     } 

// }


// extractPassword("uploads/angular_mastery_roadmap_protected.pdf" , 'sriram')


// const accessPdf = async (file) => {
//     if (!file) {
//         return 'file is required!'
//     }
//     const chunks = [];
//     const stream = fs.createReadStream(file);

//     const buffer = await new Promise((resolve, reject) => {
//         stream.on('data', (chunk) => {

//             console.log(chunk.toString())
//             // const decodedString = Buffer.from(chunk, 'base-64').toString('utf-8');

//             // chunks.push(chunk);
//             // console.log('Received chunk:', decodedString, 'bytes');
//         });
//         stream.on('end', () => {
//             const fullBuffer = Buffer.concat(chunks);
//             console.log('Complete buffer size:', fullBuffer.length, 'bytes');
//             resolve(fullBuffer);
//         });
//         stream.on('error', reject);
//     });

//     console.log(buffer)


//     const prompt = `Analyze this PDF document and extract all relevant information as structured JSON. Include:
//     - Document title and headers
//     - Main content sections
//     - Any tables or structured data
//     - Key information fields and values
//     - Important dates, names, or other entities

//     ${buffer}

//     Return only valid JSON format with proper structure. Do not include any explanatory text outside the JSON.`;



// //     async function main() {
// //         const response = await ai.models.generateContent({
// //             model: "gemini-2.5-flash",
// //             contents: prompt,
// //         });
// //         console.log(response.text);
// //     }

// //    await main();
// }



// accessPdf("uploads/angular_mastery_roadmap.pdf").catch(console.error);




// import pdfjsLib from 'pdfjs-dist/legacy/build/pdf.js'; // npm install pdfjs-dist

const pdfjsLib = require('pdfjs-dist');
const { GlobalWorkerOptions } = require('pdfjs-dist')
const { GoogleGenerativeAI } = require("@google/generative-ai");
const util = require('util')

const genAI = new GoogleGenerativeAI(api);

async function processLargePdfInChunks(filePath, batchSize = 1) {
  if (!filePath) {
    return 'file is required!';
  }

  try {
    // const pdfBuffer = await fs.promises.readFile(filePath);

    const stream = fs.createReadStream(filePath);

    const chunks = []

    const pdfBuffer = await new Promise((resolve, reject) => {
      stream.on('data', (chunk) => {
        chunks.push(chunk)
      });
      stream.on('end', () => {
        const fullBuffer = Buffer.concat(chunks);
        console.log('Complete buffer size:', fullBuffer.length, 'bytes');
        resolve(fullBuffer);
      });
      stream.on('error', reject);
    });
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(pdfBuffer) }).promise;

    const totalPages = pdf.numPages;
    console.log(`PDF has ${totalPages} pages. Processing page-by-page...`);

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const allBatchResults = [];
    let count = 0
    // Process pages in batches of batchSize (e.g., 10 pages at a time)
    for (let pageNum = 1; pageNum <= totalPages; pageNum += batchSize) {

      const batchPages = [];
      const end = Math.min(pageNum + batchSize - 1, totalPages);

      // Extract text from batch of pages
      for (let i = pageNum; i <= end; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        batchPages.push(`--- Page ${i} ---\n${pageText}`);
      }

      const batchText = batchPages.join('\n\n');

      const prompt = `Analyze this section of the PDF (pages ${pageNum}-${end}). Extract all relevant information as structured JSON. Include:
- Section titles and headers
- Main content summaries
- Tables or key data points
- Important entities (dates, names, etc.)

Content:
${batchText}

Return only valid JSON. Do not include any explanatory text outside the JSON.`;

      // const result = await model.generateContent(prompt);

      const ai = new ChatOllama({
        model: process.env.model,
        baseUrl: process.env.baseUrl
      });

      const response = await ai.invoke(prompt)
      console.log(`Response from ${ai.model}: ${response.content}`);

      count++
      console.log(response)
      // const response = await result.response;
      // let jsonText = response.text().replace(/^```json\n|\n```$/g, '').trim();
      // console.log('batchBybatch Text' , util.inspect(JSON.parse(jsonText), {depth: null}))
      // allBatchResults.push(JSON.parse(jsonText));

      // In a real app, send jsonText to the user immediately via WebSocket/SSE
      // sendToUser(jsonText);
    }

    console.log('All pages processed!');
    console.log('count', count)
    return allBatchResults;

  } catch (error) {
    console.error('Error processing large PDF:', error);
    return `Error: ${error.message}`;
  }
}

// Usage
processLargePdfInChunks('uploads/angular_mastery_roadmap.pdf', 10)
  .then(results => console.log('Final results:', util.inspect(results, { depth: null })))
  .catch(console.error);



app.listen(Port, () => {
  console.log(`Server is running on Port ${Port}`)
})
