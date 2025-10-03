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
  const { periodid, id } = req.query;

  if (!periodid || !id) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const ExpanseIdToDelete = parseFloat(id);

  try {
    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');

    const result = await periodsCollection.updateOne(
      { _id: new ObjectId(periodid) },
      { $pull: { Expanses: { Id: ExpanseIdToDelete } } }
    );

    if (result.modifiedCount === 1) {
      return res.status(200).json({ message: 'Expense deleted successfully' });
    } else {
      return res.status(404).json({ error: 'Expense not found' });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
