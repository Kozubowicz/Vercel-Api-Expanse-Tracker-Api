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
    const { userId } = req.body || {};
    if (!userId) {
      return res.status(400).json({ error: 'Missing userId' });
    }

    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');
    const usersCollection = db.collection('Users');

    // Fetch all periods for the user
    const periods = await periodsCollection.find({ UserId: userId }).toArray();

    let simplifiedPeriods = [];
    let selectedPeriod = '';

    if (periods.length > 0) {
      simplifiedPeriods = periods
        .map((period) => ({
          _id: period._id,
          Name: period.Name,
        }))
        .reverse(); // latest first

      const user = await usersCollection.findOne({
        _id: new ObjectId(userId),
      });

      selectedPeriod = user?.SelectedPeriod;

      // Check if selected period exists
      const exists = await periodsCollection.findOne({
        _id: new ObjectId(selectedPeriod),
      });

      if (!exists) {
        // Default to first period
        selectedPeriod = simplifiedPeriods[0]._id;
        await usersCollection.updateOne(
          { _id: new ObjectId(userId) },
          { $set: { SelectedPeriod: selectedPeriod } }
        );
      }
    } else {
      // No periods → clear selected
      await usersCollection.updateOne(
        { _id: new ObjectId(userId) },
        { $set: { SelectedPeriod: '' } }
      );
    }

    return res.status(200).json({
      periods: simplifiedPeriods,
      SelectedPeriod: selectedPeriod,
    });
  } catch (err) {
    console.error('Error fetching periods:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
