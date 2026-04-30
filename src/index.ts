import express from 'express';
import { MongoClient, ServerApiVersion } from 'mongodb';
import cors from 'cors';
import dotenv from 'dotenv';
import pino from 'pino-http';

dotenv.config();

const app = express();
const logger = pino();

app.use(cors());
app.use(express.json());
app.use(logger);

const PORT = process.env.PORT || 3001;
const URI = process.env.MONGODB_URI!;

const client = new MongoClient(URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    await client.connect();
    const db = client.db("smai_production");
    const signups = db.collection("waitlist");

    // Health Check
    app.get('/health', (req, res) => {
      res.status(200).json({ status: 'active', database: 'connected' });
    });

    // Landing Page Signup Endpoint
    app.post('/api/signup', async (req, res) => {
      const { email } = req.body;
      if (!email) return res.status(400).json({ error: "Email is required" });

      const result = await signups.updateOne(
        { email },
        { $set: { email, joinedAt: new Date() } },
        { upsert: true }
      );

      res.status(201).json({ message: "Welcome to the SMAI waitlist!", id: result.upsertedId });
    });

    app.listen(PORT, () => {
      console.log(`🚀 SMAI API running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Critical: Database connection failed", err);
    process.exit(1);
  }
}

run();