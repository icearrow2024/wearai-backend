import fs from 'fs';
import express from 'express';
import cors from 'cors';
import Replicate from 'replicate';

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());

// Middleware general de trazabilidad
app.use((req, res, next) => {
  fs.appendFileSync('traffic_log.txt', `[${new Date().toISOString()}] RECIBIDO: ${req.method} ${req.url}\n`);
  next();
});

app.post('/api/vton', async (req, res) => {
  const { input_images, prompt, replicate_token } = req.body;
  fs.appendFileSync('traffic_log.txt', `[API] VTON INICIADO. Token presente: ${!!replicate_token}\n`);
  
  if (!replicate_token) {
    fs.appendFileSync('traffic_log.txt', `[API] ERROR: Faltan credenciales frontales.\n`);
    return res.status(401).json({ error: "No se proporcionó el Token de Replicate desde el Frontend." });
  }

  try {
    const replicate = new Replicate({
      auth: replicate_token.trim(),
    });

    fs.appendFileSync('traffic_log.txt', `[API] Iniciando Generación con GPT-Image-2...\n`);
    const output = await replicate.run(
      `openai/gpt-image-2`,
      {
        input: {
          prompt: "Virtual try-on. background white",
          aspect_ratio: "2:3",
          quality: "low",
          input_images: input_images
        }
      }
    );

    fs.appendFileSync('traffic_log.txt', `[API] Respuesta RAW de Replicate: ${JSON.stringify(output)} - Type: ${typeof output}\n`);
    
    // El SDK v1 devuelve objetos FileOutput. Lo coaccionamos a un String (URL estática)
    let finalUrl = "";
    if (Array.isArray(output)) {
      finalUrl = output[0]?.url ? output[0].url() : String(output[0]);
    } else {
      finalUrl = output?.url ? output.url() : String(output);
    }
    
    fs.appendFileSync('traffic_log.txt', `[API] URL Extraida: ${finalUrl}\n`);
    res.json({ success: true, url: finalUrl });
    
  } catch (error) {
    fs.appendFileSync('traffic_log.txt', `[API] ERROR CRITICO DE RENDER: ${error.message}\n`);
    console.error("SDK Backend Replicate Error:", error);
    res.status(500).json({ error: error.message || "Internal Framework Error" });
  }
});

app.post('/api/remove-bg', async (req, res) => {
  const { image, replicate_token } = req.body;
  fs.appendFileSync('traffic_log.txt', `[API] REMOVE-BG INICIADO. Token presente: ${!!replicate_token}\n`);
  
  if (!replicate_token) {
    fs.appendFileSync('traffic_log.txt', `[API] ERROR: Faltan credenciales frontales.\n`);
    return res.status(401).json({ error: "No se proporcionó el Token de Replicate desde el Frontend." });
  }

  try {
    const replicate = new Replicate({
      auth: replicate_token.trim(),
    });

    fs.appendFileSync('traffic_log.txt', `[API] Iniciando Generación con cjwbw/rembg...\n`);
    const output = await replicate.run(
      "cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
      {
        input: {
          image: image
        }
      }
    );

    fs.appendFileSync('traffic_log.txt', `[API] Respuesta RAW de Replicate: ${JSON.stringify(output)} - Type: ${typeof output}\n`);
    
    let finalUrl = "";
    if (Array.isArray(output)) {
      finalUrl = output[0]?.url ? output[0].url() : String(output[0]);
    } else {
      finalUrl = output?.url ? output.url() : String(output);
    }
    
    fs.appendFileSync('traffic_log.txt', `[API] URL Extraida: ${finalUrl}\n`);
    res.json({ success: true, url: finalUrl });
    
  } catch (error) {
    fs.appendFileSync('traffic_log.txt', `[API] ERROR CRITICO DE REMOVE-BG: ${error.message}\n`);
    console.error("SDK Backend Replicate Error:", error);
    res.status(500).json({ error: error.message || "Internal Framework Error" });
  }
});

const PORT = 3001;
// Unión estricta forzosa IPv4
app.listen(PORT, '0.0.0.0', () => {
  fs.appendFileSync('traffic_log.txt', `===================\n[${new Date().toISOString()}] SERVIDOR NODE REACTIVADO EN 0.0.0.0:${PORT}\n`);
  console.log(`🤖 WearAI Backend IA escuchando puente seguro en 0.0.0.0:${PORT}...`);
});
