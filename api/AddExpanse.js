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
    const { periodId, id, name, value } = req.body || {};

    if (!periodId || id === undefined || !name || value === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');

    const newExpanse = {
      Id: parseFloat(id),
      Name: name,
      Value: parseFloat(value),
    };

    const result = await periodsCollection.updateOne(
      { _id: new ObjectId(periodId) },
      { $push: { Expanses: { $each: [newExpanse], $position: 0 } } }
    );

    if (result.modifiedCount === 1) {
      return res.status(201).json({ message: 'Adding new Expanse successful' });
    } else {
      return res.status(500).json({ error: 'Adding new Expanse failed' });
    }
  } catch (err) {
    console.error('Error in addExpanse handler:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
