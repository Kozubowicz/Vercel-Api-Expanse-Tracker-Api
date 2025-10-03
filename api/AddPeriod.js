import { MongoClient, ObjectId } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
let cachedDb = null;

// Connect to MongoDB and cache the connection
async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  await client.connect();
  cachedDb = client.db('ExpanseTracker');
  return cachedDb;
}

export default async function handler(req, res) {
  // Handle preflight request
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { userId, periodName, periodBudget } = req.body || {};

    // Validate required fields
    if (!userId || !periodName || periodBudget === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');
    const usersCollection = db.collection('Users');

    // Create new period object
    const newPeriod = {
      UserId: userId,
      Name: periodName,
      Budget: parseFloat(periodBudget),
      Expanses: [],
    };

    // Insert new period into the collection
    const result = await periodsCollection.insertOne(newPeriod);

    if (result.insertedId) {
      const newPeriodId = result.insertedId;

      // Update user's selected period
      await usersCollection.updateOne(
        { _id: new ObjectId(userId) },
        { $set: { SelectedPeriod: newPeriodId } }
      );

      // Respond with success
      return res.status(201).json({
        message: 'Adding new period successful',
        periodId: newPeriodId,
      });
    } else {
      return res.status(500).json({ error: 'Adding new period failed' });
    }
  } catch (err) {
    console.error('Error in addPeriod handler:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
