import { MongoClient } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) {
    return cachedDb;
  }

  if (!client.isConnected?.()) {
    await client.connect();
  }

  cachedDb = client.db('ExpanseTracker');
  return cachedDb;
}

export default async function handler(req, res) {
  const { mail, password } = req.query;

  if (!mail || !password) {
    return res.status(400).json({ error: 'Missing mail or password' });
  }

  try {
    const db = await connectToDatabase();
    const users = db.collection('Users');

    const user = await users.findOne({ mail });

    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    return res.status(200).json({ userId: user._id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
