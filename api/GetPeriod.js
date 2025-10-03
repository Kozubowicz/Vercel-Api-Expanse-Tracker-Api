import { MongoClient, ObjectId } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
let cachedDb = null;

// Connect to MongoDB with caching
async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  await client.connect();
  cachedDb = client.db('ExpanseTracker');
  return cachedDb;
}

export default async function handler(req, res) {
  // Handle preflight request
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { periodid } = req.query;

    if (!periodid) {
      return res.status(400).json({ error: 'Missing period ID' });
    }

    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');

    // Find the specific period by ID
    const period = await periodsCollection.findOne({
      _id: new ObjectId(periodid),
    });

    if (!period) {
      return res.status(404).json({ error: 'Period not found' });
    }

    // Return period data
    return res.status(200).json({ period });
  } catch (err) {
    console.error('Error fetching period:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
