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
    const { userId, selectedPeriodId } = req.body || {};

    if (!userId || !selectedPeriodId) {
      return res
        .status(400)
        .json({ error: 'Missing userId or selectedPeriodId' });
    }

    const db = await connectToDatabase();
    const usersCollection = db.collection('Users');

    const result = await usersCollection.updateOne(
      { _id: new ObjectId(userId) },
      { $set: { SelectedPeriod: new ObjectId(selectedPeriodId) } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res
      .status(200)
      .json({ message: 'Selected period updated successfully' });
  } catch (err) {
    console.error('Update selected period error:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
