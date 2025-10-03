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
  const { userid } = req.query;

  if (!userid) {
    return res.status(400).json({ error: 'Missing userid' });
  }

  try {
    const db = await connectToDatabase();
    const periodsCollection = db.collection('Periods');
    const usersCollection = db.collection('Users');

    // Get all periods for the user
    const periods = await periodsCollection.find({ UserId: userid }).toArray();

    let simplifiedPeriods = [];
    let SelectedPeriod = '';

    if (periods.length > 0) {
      simplifiedPeriods = periods
        .map((period) => ({ _id: period._id, Name: period.Name }))
        .reverse();

      const user = await usersCollection.findOne({ _id: new ObjectId(userid) });
      SelectedPeriod = user?.SelectedPeriod;

      const checkSelect = await periodsCollection.findOne({
        _id: SelectedPeriod,
      });

      if (!checkSelect) {
        // If SelectedPeriod is invalid, set it to the first period
        await usersCollection.updateOne(
          { _id: new ObjectId(userid) },
          { $set: { SelectedPeriod: simplifiedPeriods[0]._id } }
        );
        SelectedPeriod = simplifiedPeriods[0]._id;
      }
    } else {
      // No periods, clear SelectedPeriod
      await usersCollection.updateOne(
        { _id: new ObjectId(userid) },
        { $set: { SelectedPeriod: '' } }
      );
    }

    return res.status(200).json({
      periods: simplifiedPeriods,
      SelectedPeriod,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
