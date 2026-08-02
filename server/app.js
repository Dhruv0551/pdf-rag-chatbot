import express from "express";
import multer from "multer";
import fs from "fs/promises";
import { PDFParse } from "pdf-parse";
import ApiError from "./utils/apiError.js";
import ApiResponse from "./utils/ApiReponse.js";
import asyncHandler from "./utils/asyncHandler.js";
import { log } from "console";
import dotenv from "dotenv"
import OpenAI  from "openai";

dotenv.config({
  quiet: true
})


const client = new OpenAI({
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
  apiKey: process.env.GEMINI_API_KEY,

});

const app = express();

const upload = multer({ dest: "uploads/" });

app.listen(8080, () => {
  console.log("Server is listening on port: 8080");
});

app.get("/", (req, res) => {
  res.send("This is Homepage");
});

app.post("/uploadFile", upload.single("pdf"), async (req, res) => {
try {
    const file = req.file;
    if (!file) throw new ApiError(401, "PDF Not Uploaded");
  
    const dataBuffer = await fs.readFile(file.path);
    const parser = new PDFParse({ data: dataBuffer });
    const data = await parser.getText();
    const result = data.text;
    const chunks = result.split("\n");
    const matchingChunk = chunks.find((chunk) => chunk.toLowerCase().includes('rnn'))

    const response = await client.chat.completions.create({
      model: "gemini-3.6-flash",
      messages: [{role: 'user', content: `explain this ${matchingChunk}`}],
    })
    fs.unlink(file.path)
    parser.destroy()
    res.json(response.choices[0].message.content)
} catch (err) {
  throw new ApiError(500, err)
}
});
