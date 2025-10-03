import { MongoClient, ObjectId } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  if (!client.isConnected?.()) {
    await client.connect();
  }
  cachedDb = client.db('ExpanseTracker');
  return cachedDb;
}

export default async function handler(req, res) {
  const { periodid } = req.query;

  if (!periodid) {
    return res.status(400).json({ error: 'Missing periodid' });
  }

  try {
    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');

    const result = await periodsCollection.deleteOne({
      _id: new ObjectId(periodid),
    });

    if (result.deletedCount === 1) {
      return res.status(200).json({ message: 'Period deleted successfully' });
    } else {
      return res.status(404).json({ error: 'Period not found' });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
