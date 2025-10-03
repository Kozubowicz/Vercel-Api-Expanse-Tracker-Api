import { MongoClient, ObjectId } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  await client.connect();
  cachedDb = client.db('ExpanseTracker');
  return cachedDb;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { periodId } = req.body || {};
    if (!periodId) {
      return res.status(400).json({ error: 'Missing periodId' });
    }

    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');

    const result = await periodsCollection.deleteOne({
      _id: new ObjectId(periodId),
    });

    if (result.deletedCount === 1) {
      return res.status(200).json({ message: 'Period deleted successfully' });
    } else {
      return res.status(404).json({ error: 'Period not found' });
    }
  } catch (err) {
    console.error('Delete period error:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
