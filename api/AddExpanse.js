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
  const { periodid, id, name, value } = req.query;

  if (!periodid || !id || !name || !value) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const newExpanse = {
    Id: parseFloat(id),
    Name: name,
    Value: parseFloat(value),
  };

  try {
    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');

    const result = await periodsCollection.updateOne(
      { _id: new ObjectId(periodid) },
      { $push: { Expanses: { $each: [newExpanse], $position: 0 } } }
    );

    if (result.modifiedCount === 1) {
      return res.status(201).json({
        message: 'Adding new Expanse successful',
      });
    } else {
      return res.status(500).json({ error: 'Adding new Expanse failed' });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
