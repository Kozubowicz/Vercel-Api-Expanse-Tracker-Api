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
  const { userid, periodname, periodbudget } = req.query;

  if (!userid || !periodname || !periodbudget) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const newPeriod = {
    UserId: userid,
    Name: periodname,
    Budget: parseFloat(periodbudget),
    Expanses: [],
  };

  try {
    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');
    const usersCollection = db.collection('Users');

    const result = await periodsCollection.insertOne(newPeriod);

    if (result.insertedId) {
      const newPeriodId = result.insertedId;

      // Update user's SelectedPeriod
      await usersCollection.updateOne(
        { _id: new ObjectId(userid) },
        { $set: { SelectedPeriod: newPeriodId } }
      );

      return res.status(201).json({
        message: 'Adding new period successful',
        periodId: newPeriodId,
      });
    } else {
      return res.status(500).json({ error: 'Adding new period failed' });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
