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
  const { userid, periodid } = req.query;

  if (!userid || !periodid) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  try {
    const db = await connectToDatabase();
    const usersCollection = db.collection('Users');

    const result = await usersCollection.updateOne(
      { _id: new ObjectId(userid) },
      { $set: { SelectedPeriod: new ObjectId(periodid) } }
    );

    if (result.modifiedCount === 1) {
      return res
        .status(200)
        .json({ message: 'Selected period updated successfully' });
    } else {
      return res
        .status(404)
        .json({ error: 'User not found or period unchanged' });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
